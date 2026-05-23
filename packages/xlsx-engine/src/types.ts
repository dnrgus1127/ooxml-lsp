// Circular import type is intentional and safe — TypeScript erases it at runtime.
// DefinedNameIndex class is defined in defined-names/index.ts which imports
// DefinedName from this file.
import type { DefinedNameIndex } from "./defined-names/index.js";
import type { RelationshipGraph } from "@ooxml-tools/ooxml-core";

// ─── CellInfo ─────────────────────────────────────────────────────────────────

/**
 * Data extracted from a single `<c>` element in a worksheet.
 * Cell address is the key in the `cells` Map returned by `parseWorksheet`.
 */
export interface CellInfo {
  /** Cell address, e.g. `"A1"`. */
  ref: string;
  /**
   * Cell type from the `t` attribute.
   * Common values: `"s"` (shared string), `"n"` (number, default),
   * `"b"` (boolean), `"str"` (formula string), `"inlineStr"`, `"e"` (error).
   */
  type: string;
  /** Zero-based style index from the `s` attribute, if present. */
  styleIndex: number | undefined;
  /** Raw value string from the `<v>` child element, if present. */
  value: string | undefined;
  /** Formula string from the `<f>` child element, if present. */
  formula: string | undefined;
}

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

// ─── WorkbookGraph ───────────────────────────────────────────────────────────

/** Full semantic model of an xlsx workbook (assembled in T15). */
export interface WorkbookGraph {
  sheets: WorksheetInfo[];
  definedNames: DefinedName[];
  definedNameIndex: DefinedNameIndex;
  /**
   * Map from sheet partPath (e.g. `"xl/worksheets/sheet1.xml"`) to its
   * parsed cell data. Populated by `analyzeWorkbook` in T15.
   */
  worksheets: Map<string, { cells: Map<string, CellInfo>; dimension: string | undefined }>;
  /** Shared string table. Populated by `analyzeWorkbook` in T15. */
  sharedStrings: SharedStringIndex;
  /** Style index. Populated by `analyzeWorkbook` in T15. */
  styles: StyleIndex;
  /** OPC relationship graph from the package, for relId resolution. */
  relationships: RelationshipGraph;
}
