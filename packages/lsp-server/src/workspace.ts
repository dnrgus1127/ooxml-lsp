import type { OoxmlPackage, OoxmlPart, PackageKind } from "@ooxml-tools/ooxml-core";
import { ContentTypeMap, RelationshipGraph, parseRelationships } from "@ooxml-tools/ooxml-core";
import { dispatchAnalyze } from "@ooxml-tools/sdk";
import type { DispatchResult } from "@ooxml-tools/sdk";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";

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
 * Semantic diagnostics (layer 1) are stored in `PackageEntry.analysis` and
 * updated synchronously on every loadPackage/updatePart call.
 *
 * MS SDK diagnostics (layer 2) are stored separately in `_msDiagnostics` and
 * updated asynchronously via `setMsDiagnostics` when the sidecar responds.
 */
export class OoxmlWorkspace {
  private readonly _packages = new Map<string, PackageEntry>();
  private readonly _msDiagnostics = new Map<string, Diagnostic[]>();
  private readonly _schemaDiagnostics = new Map<string, Diagnostic[]>();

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
    this._schemaDiagnostics.delete(packageId);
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

  /** Returns the current MS SDK diagnostics for `packageId`, or `[]`. */
  getMsDiagnostics(packageId: string): Diagnostic[] {
    return this._msDiagnostics.get(packageId) ?? [];
  }

  /** Stores MS SDK diagnostics for `packageId` (replaces previous set). */
  setMsDiagnostics(packageId: string, diagnostics: Diagnostic[]): void {
    this._msDiagnostics.set(packageId, diagnostics);
  }

  /** Returns the current XML schema diagnostics for `packageId`, or `[]`. */
  getSchemaDiagnostics(packageId: string): Diagnostic[] {
    return this._schemaDiagnostics.get(packageId) ?? [];
  }

  /** Stores XML schema diagnostics for `packageId` (replaces previous set). */
  setSchemaDiagnostics(packageId: string, diagnostics: Diagnostic[]): void {
    this._schemaDiagnostics.set(packageId, diagnostics);
  }
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function buildPackage(kind: PackageKind, descriptors: PartDescriptor[]): OoxmlPackage {
  const parts = new Map<string, OoxmlPart>();
  const relationships = new RelationshipGraph();
  const contentTypes = new ContentTypeMap();
  const decoder = new TextDecoder();

  for (const { path, text } of descriptors) {
    const data =
      text !== undefined ? new TextEncoder().encode(text) : new Uint8Array();
    parts.set(path, { path, data });
  }

  // Parse all .rels files and populate the relationship graph.
  // Mirror the logic in ooxml-core/src/load.ts.
  for (const [path, part] of parts) {
    if (!path.includes("_rels/") || !path.endsWith(".rels")) continue;
    const sourcePart = relsPathToSourcePart(path);
    const xmlText = decoder.decode(part.data);
    const { rels } = parseRelationships(path, xmlText);
    relationships.addRelationships(sourcePart, rels);
  }

  return { kind, parts, contentTypes, relationships };
}

/**
 * Converts a `.rels` part path to the source part it describes.
 * Mirrors the private helper in ooxml-core/src/load.ts.
 *
 * Examples:
 *   "_rels/.rels"                  → ""              (package root)
 *   "xl/_rels/workbook.xml.rels"   → "xl/workbook.xml"
 */
function relsPathToSourcePart(relsPath: string): string {
  const match = relsPath.match(/^((?:[^/]+\/)*)_rels\/(.+)\.rels$/);
  if (!match) return "";
  const dir = match[1] ?? "";
  const file = match[2] ?? "";
  if (file === ".") return "";
  return dir + file;
}
