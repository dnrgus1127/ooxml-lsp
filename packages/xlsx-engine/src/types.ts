// ─── WorksheetInfo ────────────────────────────────────────────────────────────

/** Metadata for a single worksheet entry from workbook.xml <sheets>. */
export interface WorksheetInfo {
  /** Display name of the sheet (the `name` attribute). */
  name: string;
  /** Numeric sheet ID as a string (the `sheetId` attribute). */
  sheetId: string;
  /** Relationship ID used to locate the part (the `r:id` attribute). */
  rId: string;
  /**
   * Resolved part path within the package (e.g. `"xl/worksheets/sheet1.xml"`).
   * `undefined` when the r:id has no matching relationship.
   */
  partPath: string | undefined;
}

// ─── SharedStringIndex ────────────────────────────────────────────────────────

/** Index of shared string table entries (populated in T12). */
export interface SharedStringIndex {
  items: string[];
}

// ─── StyleIndex ───────────────────────────────────────────────────────────────

/** Parsed style table snapshot (populated in T12). */
export interface StyleIndex {
  /** numFmtId → format code */
  numFmts: Record<number, string>;
  /** Cell XF array entries (cellXfs) */
  xfs: Array<{ numFmtId: number; fontId: number }>;
}

// ─── FormulaReference ────────────────────────────────────────────────────────

/** A formula cell reference extracted from a worksheet (populated in T13). */
export interface FormulaReference {
  cellRef: string;
  formula: string;
  sheetName: string;
}

// ─── DefinedName ─────────────────────────────────────────────────────────────

/** A named range or constant from workbook.xml <definedNames>. */
export interface DefinedName {
  /** The `name` attribute value. */
  name: string;
  /** The formula / range string (element text content). */
  refersTo: string;
}

/** Map from name → DefinedName for O(1) lookup (populated in T13). */
export type DefinedNameIndex = Map<string, DefinedName>;

// ─── WorkbookGraph ───────────────────────────────────────────────────────────

/** Full semantic model of an xlsx workbook (assembled in T15). */
export interface WorkbookGraph {
  sheets: WorksheetInfo[];
  definedNames: DefinedName[];
  definedNameIndex: DefinedNameIndex;
}
