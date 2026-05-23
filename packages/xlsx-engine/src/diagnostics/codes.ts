/** xlsx-engine specific diagnostic codes. */
export const XLSX_DIAG_CODES = {
  /** A sheet's r:id has no matching relationship (partPath is undefined). */
  WORKSHEET_MISSING: "XLSX001",
  /** A sheet's resolved partPath is not present in the worksheets map. */
  WORKSHEET_NOT_FOUND: "XLSX002",
  /** A cell's shared-string index is out of bounds in the sst table. */
  SHARED_STRING_OUT_OF_RANGE: "XLSX003",
  /** A cell's style index is out of bounds in the cellXfs table. */
  STYLE_INDEX_OUT_OF_RANGE: "XLSX004",
  /** Two or more defined names share the same name (case-sensitive). */
  DUPLICATE_DEFINED_NAME: "XLSX005",
  /** A cell address lies outside the range declared by <dimension>. */
  DIMENSION_MISMATCH: "XLSX006",
  /** A cell's `r` attribute is not a valid A1-notation address. */
  INVALID_CELL_REF: "XLSX007",
} as const;

export type XlsxDiagCode = (typeof XLSX_DIAG_CODES)[keyof typeof XLSX_DIAG_CODES];
