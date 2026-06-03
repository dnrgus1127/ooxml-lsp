import { spawn } from "node:child_process";
import type { OoxmlPackage, Diagnostic } from "@ooxml-tools/ooxml-core";
import {
  MsValidatorProcess,
  childProcessTransport,
} from "./spawn.js";
import { normalizeError } from "./normalize.js";
import { resolveBinPath } from "./binPath.js";
import { packPackage } from "./pack.js";
import { sanitizeDanglingRelationships } from "./sanitize.js";
import type { FileFormatVersion, MsResponse } from "./protocol.js";
import { LruCache, makeCacheKey } from "./cache.js";
import { RequestMetrics } from "./metrics.js";
import type { MetricsSnapshot } from "./metrics.js";

export type { FileFormatVersion } from "./protocol.js";
export { MsValidatorUnavailableError } from "./binPath.js";
export type { MetricsSnapshot } from "./metrics.js";

export interface MsValidatorOptions {
  version?: FileFormatVersion;
  binPath?: string;
  timeoutMs?: number;
  cacheSize?: number;
  warmup?: boolean;
  onSlow?: (durationMs: number) => void;
  onUnavailable?: () => void;
}

export class MsValidator {
  private proc: MsValidatorProcess;
  private version: FileFormatVersion;
  private timeoutMs: number;
  private cache: LruCache;
  private metrics: RequestMetrics;
  private warmupPromise: Promise<void> | undefined;

  constructor(
    proc: MsValidatorProcess,
    version: FileFormatVersion,
    timeoutMs: number,
    cacheSize: number,
    metrics: RequestMetrics,
    warmupPromise?: Promise<void>,
  ) {
    this.proc = proc;
    this.version = version;
    this.timeoutMs = timeoutMs;
    this.cache = new LruCache(cacheSize);
    this.metrics = metrics;
    this.warmupPromise = warmupPromise;
  }

  async validatePackage(pkg: OoxmlPackage): Promise<Diagnostic[]> {
    // Serialize behind warmup so cold-start cost is paid before real requests.
    if (this.warmupPromise !== undefined) {
      await this.warmupPromise;
      this.warmupPromise = undefined;
    }

    const cacheKey = makeCacheKey(pkg, this.version);
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached;

    // Drop relationships that point at parts missing from the package. The MS
    // SDK aborts the whole validation when it hits such a dangling target
    // (e.g. a rebuilt file that lost docProps/thumbnail.jpeg but kept its
    // relationship); stripping them lets the rest of the package validate,
    // and each dropped target is surfaced as its own diagnostic.
    const { pkg: sanitizedPkg, diagnostics: danglingDiagnostics } =
      sanitizeDanglingRelationships(pkg);

    const zipBytes = packPackage(sanitizedPkg);
    // Avoid `String.fromCharCode(...zipBytes)` — spreading a multi-MB
    // Uint8Array as function arguments overflows the JS call stack on
    // large packages (e.g. a PPTX with many embedded xlsx).
    const packageBytes = Buffer.from(zipBytes).toString("base64");

    const start = Date.now();
    const res = await this.proc.request<MsResponse>(
      "validate",
      { packageBytes, fileFormatVersion: this.version },
      this.timeoutMs,
    );
    this.metrics.record(Date.now() - start);

    if (!res.ok) {
      throw new Error(`ms-validator error: ${res.error.message}`);
    }

    const diagnostics = [
      ...danglingDiagnostics,
      ...res.diagnostics.map(normalizeError),
    ];
    this.cache.set(cacheKey, diagnostics);
    return diagnostics;
  }

  getMetrics(): MetricsSnapshot {
    return this.metrics.getMetrics();
  }

  dispose(): void {
    this.proc.dispose();
    this.cache.clear();
  }
}

// Factory — resolves binary, creates process, returns MsValidator.
export async function createMsValidator(
  options: MsValidatorOptions = {},
): Promise<MsValidator> {
  const version = options.version ?? "Microsoft365";
  const timeoutMs = options.timeoutMs ?? 5_000;
  const cacheSize = options.cacheSize ?? 32;
  const warmup = options.warmup ?? true;
  const binPath = options.binPath ?? resolveBinPath();

  const proc = new MsValidatorProcess(() => {
    const child = spawn(binPath, [], {
      stdio: ["pipe", "pipe", "inherit"],
    });
    return childProcessTransport(child);
  });

  const metrics = new RequestMetrics();
  if (options.onSlow !== undefined) {
    const cb = options.onSlow;
    metrics.on("slow", (durationMs: number) => cb(durationMs));
  }
  if (options.onUnavailable !== undefined) {
    proc.on("unavailable", options.onUnavailable);
  }

  // Build a warmup promise that fires a dummy validate and ignores failures.
  let warmupPromise: Promise<void> | undefined;
  if (warmup) {
    const emptyPkg: OoxmlPackage = {
      kind: "docx",
      parts: new Map(),
      contentTypes: { defaults: {}, overrides: {} },
      relationships: { getRelationships: () => [] } as unknown as OoxmlPackage["relationships"],
    };
    const emptyBytes = Buffer.from(packPackage(emptyPkg)).toString("base64");
    warmupPromise = proc
      .request<MsResponse>("validate", { packageBytes: emptyBytes, fileFormatVersion: version }, timeoutMs)
      .then(() => undefined)
      .catch(() => undefined);
  }

  return new MsValidator(proc, version, timeoutMs, cacheSize, metrics, warmupPromise);
}
