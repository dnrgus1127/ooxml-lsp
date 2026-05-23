import type { Diagnostic, Relationship } from "../types.js";
import { createDiagnostic, DIAG_CODES } from "../diagnostics.js";
import { DiagnosticSeverity } from "../types.js";

// ─── ResolvedRelationship ─────────────────────────────────────────────────────

/**
 * A {@link Relationship} augmented with a fully-resolved target path.
 * - Internal targets: resolved relative to the source part's directory,
 *   with `.` and `..` segments collapsed and no leading `/`.
 * - External targets: identical to the original `target` string.
 */
export interface ResolvedRelationship extends Relationship {
  resolvedTarget: string;
}

// ─── RelationshipGraph ────────────────────────────────────────────────────────

/**
 * Builds and queries the OPC relationship graph for an entire package.
 *
 * Each source part (e.g. `"xl/workbook.xml"`) maps to its resolved
 * relationships.  Duplicate `Id` values within the same source part are
 * reported as {@link Diagnostic | Diagnostics} (OXML008) and skipped.
 */
export class RelationshipGraph {
  private readonly _map: Map<string, ResolvedRelationship[]> = new Map();

  /**
   * Add relationships for a source part.
   * Returns diagnostics for any duplicate `Id` values found within the batch.
   */
  addRelationships(sourcePart: string, rels: Relationship[]): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];
    const seenIds = new Set<string>();
    const resolved: ResolvedRelationship[] = [];

    for (const rel of rels) {
      if (seenIds.has(rel.id)) {
        diagnostics.push(
          createDiagnostic({
            severity: DiagnosticSeverity.error,
            code: DIAG_CODES.DUPLICATE_REL_ID,
            message: `Duplicate relationship Id "${rel.id}" in ${sourcePart}`,
            partPath: sourcePart,
          }),
        );
        continue;
      }
      seenIds.add(rel.id);

      const resolvedTarget =
        rel.targetMode === "External"
          ? rel.target
          : resolveInternalTarget(sourcePart, rel.target);

      resolved.push({ ...rel, resolvedTarget });
    }

    const existing = this._map.get(sourcePart) ?? [];
    this._map.set(sourcePart, [...existing, ...resolved]);
    return diagnostics;
  }

  /** Returns all resolved relationships for the given source part. */
  getBySource(sourcePart: string): ResolvedRelationship[] {
    return this._map.get(sourcePart) ?? [];
  }

  /**
   * Looks up a single relationship by source part and relationship Id.
   * Returns `undefined` when no match is found.
   */
  resolve(sourcePart: string, id: string): ResolvedRelationship | undefined {
    const rels = this._map.get(sourcePart);
    if (rels === undefined) return undefined;
    return rels.find((r) => r.id === id);
  }
}

// ─── Path resolution helpers ──────────────────────────────────────────────────

/**
 * Resolves an Internal relationship target relative to a source part's directory.
 *
 * Algorithm:
 *  1. Extract the directory of `sourcePart` (everything up to the last `/`).
 *  2. Concatenate directory + target.
 *  3. Normalize: collapse `.` and `..` segments, drop empty segments.
 *  4. Result has no leading `/`.
 */
function resolveInternalTarget(sourcePart: string, target: string): string {
  const lastSlash = sourcePart.lastIndexOf("/");
  const sourceDir = lastSlash >= 0 ? sourcePart.slice(0, lastSlash + 1) : "";
  return normalizePath(sourceDir + target);
}

/**
 * Normalises a path string by collapsing `.` / `..` segments and
 * discarding empty segments (including a leading `/`).
 */
function normalizePath(path: string): string {
  const result: string[] = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") {
      // skip empty (handles leading '/') and current-directory segments
    } else if (seg === "..") {
      result.pop();
    } else {
      result.push(seg);
    }
  }
  return result.join("/");
}
