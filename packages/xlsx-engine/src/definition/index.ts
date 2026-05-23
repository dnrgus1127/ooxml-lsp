import type { WorkbookGraph } from "../types.js";

// ─── RelDefinition ────────────────────────────────────────────────────────────

/** Result of resolving a relationship Id to its target part. */
export interface RelDefinition {
  /** Resolved part path within the package, e.g. `"xl/worksheets/sheet1.xml"`. */
  targetPart: string;
}

// ─── PartDefinition ───────────────────────────────────────────────────────────

/** A "go to definition" result pointing at a specific part file. */
export interface PartDefinition {
  /** Part path of the target file within the package. */
  partPath: string;
}

// ─── definitionOfRelId ────────────────────────────────────────────────────────

/**
 * Resolves a relationship Id to its target part path.
 *
 * @param graph       Assembled workbook graph.
 * @param sourcePart  Source part that owns the relationship, e.g. `"xl/workbook.xml"`.
 * @param relId       Relationship Id, e.g. `"rId1"`.
 * @returns           `{ targetPart }` or `undefined` when the Id is unknown.
 */
export function definitionOfRelId(
  graph: WorkbookGraph,
  sourcePart: string,
  relId: string,
): RelDefinition | undefined {
  const resolved = graph.relationships.resolve(sourcePart, relId);
  if (resolved === undefined) return undefined;
  return { targetPart: resolved.resolvedTarget };
}

// ─── definitionOfStyle ────────────────────────────────────────────────────────

/**
 * Returns a {@link PartDefinition} pointing to `xl/styles.xml`.
 * The `index` parameter is accepted for API symmetry and future range
 * resolution but is not used to reject out-of-range values.
 */
export function definitionOfStyle(
  _graph: WorkbookGraph,
  _index: number,
): PartDefinition {
  return { partPath: "xl/styles.xml" };
}

// ─── definitionOfSharedString ─────────────────────────────────────────────────

/**
 * Returns a {@link PartDefinition} pointing to `xl/sharedStrings.xml`.
 * The `index` parameter is accepted for API symmetry and future range
 * resolution but is not used to reject out-of-range values.
 */
export function definitionOfSharedString(
  _graph: WorkbookGraph,
  _index: number,
): PartDefinition {
  return { partPath: "xl/sharedStrings.xml" };
}
