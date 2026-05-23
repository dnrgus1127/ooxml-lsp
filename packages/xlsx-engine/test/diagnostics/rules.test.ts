import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { brokenXlsxRelId } from "@ooxml-tools/test-fixtures";
import {
  workbookSheetRelMissing,
  worksheetTargetMissing,
  sharedStringIndexOutOfRange,
  styleIndexOutOfRange,
  duplicateDefinedName,
  dimensionMismatch,
  invalidCellReference,
} from "../../src/diagnostics/rules.js";
import { runXlsxDiagnostics } from "../../src/diagnostics/run.js";
import { XLSX_DIAG_CODES } from "../../src/diagnostics/codes.js";
import { parseWorkbook } from "../../src/workbook/parser.js";
import { buildDefinedNameIndex } from "../../src/defined-names/index.js";
import type { WorkbookGraph } from "../../src/types.js";
import type { WorksheetInfo } from "../../src/types.js";

// ─── Decode helper ────────────────────────────────────────────────────────────

function decode(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let out = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)),
    );
  }
  return out;
}

// ─── workbookSheetRelMissing ──────────────────────────────────────────────────

describe("workbookSheetRelMissing", () => {
  it("returns empty when all sheets have partPaths", () => {
    const sheets: WorksheetInfo[] = [
      { name: "Sheet1", sheetId: "1", rId: "rId1", partPath: "xl/worksheets/sheet1.xml" },
    ];
    expect(workbookSheetRelMissing(sheets)).toHaveLength(0);
  });

  it("emits XLSX001 for a sheet with no partPath", () => {
    const sheets: WorksheetInfo[] = [
      { name: "Sheet1", sheetId: "1", rId: "rIdMissing", partPath: undefined },
    ];
    const diags = workbookSheetRelMissing(sheets);
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.WORKSHEET_MISSING);
  });
});

// ─── worksheetTargetMissing ───────────────────────────────────────────────────

describe("worksheetTargetMissing", () => {
  it("returns empty when all partPaths are in the worksheets map", () => {
    const sheets: WorksheetInfo[] = [
      { name: "S1", sheetId: "1", rId: "r1", partPath: "xl/worksheets/sheet1.xml" },
    ];
    const ws = new Map([["xl/worksheets/sheet1.xml", { cells: new Map(), dimension: undefined }]]);
    expect(worksheetTargetMissing(sheets, ws)).toHaveLength(0);
  });

  it("emits XLSX002 when a partPath is absent from the worksheets map", () => {
    const sheets: WorksheetInfo[] = [
      { name: "Ghost", sheetId: "1", rId: "r1", partPath: "xl/worksheets/ghost.xml" },
    ];
    const diags = worksheetTargetMissing(sheets, new Map());
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.WORKSHEET_NOT_FOUND);
  });
});

// ─── sharedStringIndexOutOfRange ─────────────────────────────────────────────

describe("sharedStringIndexOutOfRange", () => {
  it("returns empty when all sst indices are valid", () => {
    const cells = new Map([["A1", { ref: "A1", type: "s", styleIndex: undefined, value: "0", formula: undefined }]]);
    const ws = new Map([["xl/worksheets/s.xml", { cells, dimension: undefined }]]);
    const sst = { items: ["Hello"] };
    expect(sharedStringIndexOutOfRange(ws, sst)).toHaveLength(0);
  });

  it("emits XLSX003 when sst index is out of bounds", () => {
    const cells = new Map([["A1", { ref: "A1", type: "s", styleIndex: undefined, value: "5", formula: undefined }]]);
    const ws = new Map([["xl/worksheets/s.xml", { cells, dimension: undefined }]]);
    const diags = sharedStringIndexOutOfRange(ws, { items: ["a", "b"] });
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.SHARED_STRING_OUT_OF_RANGE);
  });
});

// ─── styleIndexOutOfRange ─────────────────────────────────────────────────────

describe("styleIndexOutOfRange", () => {
  it("returns empty when styleIndex is within bounds", () => {
    const cells = new Map([["A1", { ref: "A1", type: "n", styleIndex: 0, value: "1", formula: undefined }]]);
    const ws = new Map([["xl/worksheets/s.xml", { cells, dimension: undefined }]]);
    const styles = { numFmts: {}, xfs: [{ numFmtId: 0, fontId: 0 }] };
    expect(styleIndexOutOfRange(ws, styles)).toHaveLength(0);
  });

  it("emits XLSX004 when styleIndex >= xfs.length", () => {
    const cells = new Map([["A1", { ref: "A1", type: "n", styleIndex: 99, value: "1", formula: undefined }]]);
    const ws = new Map([["xl/worksheets/s.xml", { cells, dimension: undefined }]]);
    const diags = styleIndexOutOfRange(ws, { numFmts: {}, xfs: [] });
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.STYLE_INDEX_OUT_OF_RANGE);
  });
});

// ─── duplicateDefinedName ─────────────────────────────────────────────────────

describe("duplicateDefinedName", () => {
  it("returns empty for unique names", () => {
    expect(duplicateDefinedName([
      { name: "A", refersTo: "1" },
      { name: "B", refersTo: "2" },
    ])).toHaveLength(0);
  });

  it("emits XLSX005 for duplicate name", () => {
    const diags = duplicateDefinedName([
      { name: "MyRange", refersTo: "Sheet1!A1" },
      { name: "MyRange", refersTo: "Sheet1!B1" },
    ]);
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.DUPLICATE_DEFINED_NAME);
  });
});

// ─── dimensionMismatch ────────────────────────────────────────────────────────

describe("dimensionMismatch", () => {
  it("returns empty when all cells are within dimension", () => {
    const cells = new Map([
      ["A1", { ref: "A1", type: "n", styleIndex: undefined, value: "1", formula: undefined }],
    ]);
    expect(dimensionMismatch("p", cells, "A1:C3")).toHaveLength(0);
  });

  it("emits XLSX006 for a cell outside dimension", () => {
    const cells = new Map([
      ["D4", { ref: "D4", type: "n", styleIndex: undefined, value: "1", formula: undefined }],
    ]);
    const diags = dimensionMismatch("p", cells, "A1:C3");
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.DIMENSION_MISMATCH);
  });

  it("returns empty when dimension is undefined", () => {
    const cells = new Map([
      ["Z99", { ref: "Z99", type: "n", styleIndex: undefined, value: "1", formula: undefined }],
    ]);
    expect(dimensionMismatch("p", cells, undefined)).toHaveLength(0);
  });
});

// ─── invalidCellReference ────────────────────────────────────────────────────

describe("invalidCellReference", () => {
  it("returns empty for valid A1 addresses", () => {
    const cells = new Map([
      ["A1", { ref: "A1", type: "n", styleIndex: undefined, value: "1", formula: undefined }],
    ]);
    expect(invalidCellReference("p", cells)).toHaveLength(0);
  });

  it("emits XLSX007 for a non-A1 ref attribute", () => {
    const cells = new Map([
      ["BADREF", { ref: "BADREF", type: "n", styleIndex: undefined, value: "1", formula: undefined }],
    ]);
    const diags = invalidCellReference("p", cells);
    expect(diags).toHaveLength(1);
    expect(diags[0]?.code).toBe(XLSX_DIAG_CODES.INVALID_CELL_REF);
  });
});

// ─── Integration: brokenXlsxRelId ────────────────────────────────────────────

describe("runXlsxDiagnostics – integration with brokenXlsxRelId", () => {
  it("detects XLSX001 (missing worksheet rel) for brokenXlsxRelId package", async () => {
    const { pkg } = await loadPackage(brokenXlsxRelId());
    const xml = decode(pkg.parts.get("xl/workbook.xml")!.data);
    const rels = pkg.relationships.getBySource("xl/workbook.xml");
    const { sheets, definedNames } = parseWorkbook(xml, rels);
    const { index: definedNameIndex } = buildDefinedNameIndex(definedNames);

    const graph: WorkbookGraph = {
      sheets,
      definedNames,
      definedNameIndex,
      worksheets: new Map(),
      sharedStrings: { items: [] },
      styles: { numFmts: {}, xfs: [] },
    };

    const diags = runXlsxDiagnostics(graph);
    expect(diags.some((d) => d.code === XLSX_DIAG_CODES.WORKSHEET_MISSING)).toBe(true);
  });
});
