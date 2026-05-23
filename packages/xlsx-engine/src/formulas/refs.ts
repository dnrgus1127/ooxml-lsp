import type { FormulaReference } from "../types.js";

// ─── Regex constants ──────────────────────────────────────────────────────────

/** Matches a single cell address (with optional `$` absolute markers). */
const CELL = String.raw`\$?[A-Za-z]{1,3}\$?[1-9][0-9]*`;
/** Matches a cell address or range (cell:cell). */
const RANGE = `${CELL}(?::${CELL})?`;

/**
 * Pass 1 – sheet-qualified references.
 * Captures:
 *   [1] quoted sheet name content (without surrounding `'`)
 *   [2] unquoted sheet name
 *   [3] cell / range address
 */
const SHEET_QUAL_RE = new RegExp(
  String.raw`(?:'((?:[^']|'')*)'|([A-Za-z][A-Za-z0-9._\-]*))!(` + RANGE + `)`,
  "g",
);

/**
 * Pass 2 – bare A1-style cell / range references.
 * Negative lookbehind prevents matching inside sheet-qualified refs (`!A1`).
 * Negative lookahead prevents matching partial words or function calls.
 */
const BARE_REF_RE = new RegExp(
  String.raw`(?<![A-Za-z0-9_$!'])(` + RANGE + String.raw`)(?![A-Za-z0-9_(])`,
  "g",
);

/**
 * Pass 3 – identifier tokens (potential named-range references).
 * Matches word-like identifiers that are NOT followed by `(` (function calls)
 * and NOT preceded by `!` (already captured as a sheet qualifier).
 */
const IDENT_RE =
  /(?<![A-Za-z0-9_$!'])[A-Za-z_][A-Za-z0-9_.]*(?![A-Za-z0-9_!.('"])/g;

/**
 * Strips double-quoted string literals from a formula, replacing each with
 * spaces of equal length so that character positions are preserved for
 * `covered` range tracking.
 */
const STR_LITERAL_RE = /"[^"]*"/g;

/**
 * Excel built-in constants that are NOT named ranges.
 * Excluded from Pass 3 identifier extraction.
 */
const EXCEL_CONSTANTS = new Set(["TRUE", "FALSE"]);

// ─── extractReferences ────────────────────────────────────────────────────────

/**
 * Extracts all cell/range/named-range references from an Excel formula string.
 *
 * Uses a three-pass regex strategy:
 *  1. Sheet-qualified refs: `Sheet1!A1:B10`, `'Monthly Sales'!C5`
 *  2. Bare A1-style refs: `A1`, `$A$1`, `A1:B10`
 *  3. Identifier tokens not followed by `(`: potential named-range references
 *
 * String literals (`"…"`) are stripped before passes 2–3 so their content
 * is not mistaken for cell addresses or named ranges.
 * Excel built-in constants (`TRUE`, `FALSE`) are excluded from pass 3.
 *
 * Each returned {@link FormulaReference} carries:
 * - `cellRef`   – the cell address, range, or name token
 * - `formula`   – the original formula string (for diagnostic context)
 * - `sheetName` – explicit sheet name from the reference, or `contextSheet`
 *
 * @param formula      The formula text (the leading `=` is optional / ignored).
 * @param contextSheet Sheet that contains this formula (used when a ref has no
 *                     explicit sheet qualifier).
 */
export function extractReferences(
  formula: string,
  contextSheet?: string,
): FormulaReference[] {
  const refs: FormulaReference[] = [];
  /** Positions [start, end) already consumed by an earlier pass. */
  const covered: Array<[number, number]> = [];

  const isCovered = (s: number, e: number): boolean =>
    covered.some(([cs, ce]) => s >= cs && e <= ce);

  // ── Pass 1: sheet-qualified (run on original formula) ─────────────────────
  SHEET_QUAL_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SHEET_QUAL_RE.exec(formula)) !== null) {
    // Unescape '' → ' in quoted sheet names
    const sheetName =
      m[1] !== undefined ? m[1].replace(/''/g, "'") : (m[2] ?? "");
    const cellRef = m[3] ?? "";
    refs.push({ cellRef, formula, sheetName });
    covered.push([m.index, m.index + m[0].length]);
  }

  // Strip string literals for passes 2–3 (preserve length for index tracking)
  const stripped = formula.replace(
    STR_LITERAL_RE,
    (s) => " ".repeat(s.length),
  );

  // ── Pass 2: bare A1-style refs ─────────────────────────────────────────────
  BARE_REF_RE.lastIndex = 0;
  while ((m = BARE_REF_RE.exec(stripped)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (isCovered(start, end)) continue;
    const cellRef = m[1] ?? "";
    refs.push({ cellRef, formula, sheetName: contextSheet ?? "" });
    covered.push([start, end]);
  }

  // ── Pass 3: identifier tokens (potential named ranges) ────────────────────
  IDENT_RE.lastIndex = 0;
  while ((m = IDENT_RE.exec(stripped)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (isCovered(start, end)) continue;
    const token = m[0];
    // Skip Excel built-in constants
    if (EXCEL_CONSTANTS.has(token.toUpperCase())) continue;
    refs.push({ cellRef: token, formula, sheetName: contextSheet ?? "" });
    covered.push([start, end]);
  }

  return refs;
}
