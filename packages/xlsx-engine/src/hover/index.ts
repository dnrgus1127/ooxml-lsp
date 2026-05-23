import type { WorkbookGraph, FormulaReference } from "../types.js";
import { extractReferences } from "../formulas/refs.js";

// ─── StyleSummary ─────────────────────────────────────────────────────────────

/** Human-readable summary of a cell style for hover display. */
export interface StyleSummary {
  /** Resolved number format string, if a non-default format is applied. */
  numFmt?: string;
}

// ─── hoverSharedString ────────────────────────────────────────────────────────

/**
 * Returns the shared string text for the given zero-based index, or
 * `undefined` when the index is out of range.
 */
export function hoverSharedString(
  graph: WorkbookGraph,
  index: number,
): string | undefined {
  return graph.sharedStrings.items[index];
}

// ─── hoverStyle ───────────────────────────────────────────────────────────────

/**
 * Returns a {@link StyleSummary} for the given zero-based cellXfs index, or
 * `undefined` when the index is out of range.
 */
export function hoverStyle(
  graph: WorkbookGraph,
  index: number,
): StyleSummary | undefined {
  const xf = graph.styles.xfs[index];
  if (xf === undefined) return undefined;

  const numFmt =
    xf.numFmtId !== 0
      ? (graph.styles.numFmts[xf.numFmtId] ?? undefined)
      : undefined;

  return { ...(numFmt !== undefined && { numFmt }) };
}

// ─── hoverFormula ─────────────────────────────────────────────────────────────

/** Result returned by {@link hoverFormula}. */
export interface FormulaHoverResult {
  /** All cell/range/named-range references found in the formula text. */
  references: FormulaReference[];
}

/**
 * Extracts all references from a formula string.
 *
 * @param graph        The assembled workbook graph (currently unused, reserved
 *                     for future named-range resolution).
 * @param formulaText  Raw formula text, e.g. `"SUM(Sheet1!A1:B2)"`.
 * @param contextSheet Optional sheet name for bare A1 references.
 */
export function hoverFormula(
  graph: WorkbookGraph,
  formulaText: string,
  contextSheet?: string,
): FormulaHoverResult {
  void graph; // reserved for future named-range resolution
  return { references: extractReferences(formulaText, contextSheet) };
}
