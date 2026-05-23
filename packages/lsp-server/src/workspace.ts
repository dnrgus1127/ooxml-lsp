import type { OoxmlPackage, OoxmlPart, PackageKind } from "@ooxml-tools/ooxml-core";
import { ContentTypeMap, RelationshipGraph } from "@ooxml-tools/ooxml-core";
import { dispatchAnalyze } from "@ooxml-tools/sdk";
import type { DispatchResult } from "@ooxml-tools/sdk";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface PartDescriptor {
  path: string;
  contentType: string;
  text?: string | undefined;
}

export interface PackageEntry {
  pkg: OoxmlPackage;
  analysis: DispatchResult;
}

// ─── OoxmlWorkspace ───────────────────────────────────────────────────────────

/**
 * In-memory store of loaded OOXML packages and their analysis results.
 *
 * The workspace receives pre-parsed part descriptors from the VS Code extension
 * (via custom LSP requests) and creates minimal {@link OoxmlPackage} instances
 * that can be analyzed by {@link dispatchAnalyze}.
 */
export class OoxmlWorkspace {
  private readonly _packages = new Map<string, PackageEntry>();

  /**
   * Load (or reload) a package from part descriptors.
   * Replaces any existing entry for the same `packageId`.
   */
  loadPackage(
    packageId: string,
    kind: PackageKind,
    parts: PartDescriptor[],
  ): void {
    const pkg = buildPackage(kind, parts);
    const analysis = dispatchAnalyze(pkg);
    this._packages.set(packageId, { pkg, analysis });
  }

  /**
   * Update a single part in an already-loaded package and re-analyze.
   * No-op if `packageId` is not registered.
   */
  updatePart(packageId: string, path: string, text: string): void {
    const entry = this._packages.get(packageId);
    if (entry === undefined) return;

    const data = new TextEncoder().encode(text);
    const parts = new Map<string, OoxmlPart>(entry.pkg.parts);
    parts.set(path, { path, data });

    const pkg: OoxmlPackage = { ...entry.pkg, parts };
    const analysis = dispatchAnalyze(pkg);
    this._packages.set(packageId, { pkg, analysis });
  }

  /** Returns the latest analysis result for `packageId`, or `undefined`. */
  getAnalysis(packageId: string): DispatchResult | undefined {
    return this._packages.get(packageId)?.analysis;
  }

  /** Returns the full package entry (pkg + analysis), or `undefined`. */
  getEntry(packageId: string): PackageEntry | undefined {
    return this._packages.get(packageId);
  }

  /** Returns the package kind stored for `packageId`, or `undefined`. */
  getKind(packageId: string): PackageKind | undefined {
    return this._packages.get(packageId)?.pkg.kind;
  }
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function buildPackage(kind: PackageKind, descriptors: PartDescriptor[]): OoxmlPackage {
  const parts = new Map<string, OoxmlPart>();
  const relationships = new RelationshipGraph();
  const contentTypes = new ContentTypeMap();

  for (const { path, text } of descriptors) {
    const data =
      text !== undefined ? new TextEncoder().encode(text) : new Uint8Array();
    parts.set(path, { path, data });
  }

  return { kind, parts, contentTypes, relationships };
}
