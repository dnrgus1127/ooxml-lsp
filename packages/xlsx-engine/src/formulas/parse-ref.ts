/** Parsed result of an A1-style cell reference. */
export interface ParsedA1 {
  /** Zero-based column index (A = 0, B = 1, Z = 25, AA = 26, …). */
  col: number;
  /** Zero-based row index (row 1 = 0). */
  row: number;
}

const A1_RE = /^([A-Z]+)(\d+)$/;

/**
 * Parses an A1-style cell address into zero-based column and row indices.
 * Leading `$` absolute markers are stripped before parsing.
 *
 * @returns `{ col, row }` or `undefined` when the input is not a valid A1 ref.
 *
 * @example
 * parseA1("A1")    // → { col: 0, row: 0 }
 * parseA1("$A$1")  // → { col: 0, row: 0 }
 * parseA1("AA3")   // → { col: 26, row: 2 }
 */
export function parseA1(ref: string): ParsedA1 | undefined {
  const m = A1_RE.exec(ref.replace(/\$/g, "").toUpperCase());
  if (m === null) return undefined;

  const colStr = m[1]!;
  const rowStr = m[2]!;

  // Convert column letters to 0-based index (A=0, Z=25, AA=26, …)
  let col = 0;
  for (let i = 0; i < colStr.length; i++) {
    col = col * 26 + (colStr.charCodeAt(i) - 64); // 'A' = 65, so -64 gives 1-based
  }
  col -= 1; // shift to 0-based

  const row = parseInt(rowStr, 10) - 1; // 1-based → 0-based

  return { col, row };
}
