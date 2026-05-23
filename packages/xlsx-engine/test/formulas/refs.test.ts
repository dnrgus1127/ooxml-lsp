import { describe, expect, it } from "vitest";
import { extractReferences } from "../../src/formulas/refs.js";
import { buildDefinedNameIndex } from "../../src/defined-names/index.js";

describe("extractReferences – bare cell refs", () => {
  it("returns empty array for a numeric literal", () => {
    expect(extractReferences("42")).toHaveLength(0);
  });

  it("returns empty array for a text literal", () => {
    expect(extractReferences('"hello"')).toHaveLength(0);
  });

  it("extracts a single bare A1 ref with contextSheet", () => {
    const refs = extractReferences("A1", "Sheet1");
    expect(refs).toHaveLength(1);
    expect(refs[0]).toEqual({
      cellRef: "A1",
      formula: "A1",
      sheetName: "Sheet1",
    });
  });

  it("extracts bare A1 ref without contextSheet → sheetName empty string", () => {
    const refs = extractReferences("A1");
    expect(refs).toHaveLength(1);
    expect(refs[0]?.sheetName).toBe("");
  });

  it("extracts a range A1:B10 with contextSheet", () => {
    const refs = extractReferences("SUM(A1:B10)", "Sheet1");
    expect(refs).toHaveLength(1);
    expect(refs[0]).toEqual({
      cellRef: "A1:B10",
      formula: "SUM(A1:B10)",
      sheetName: "Sheet1",
    });
  });

  it("does not match function names like SUM or TRUE", () => {
    const refs = extractReferences("SUM(TRUE)");
    expect(refs).toHaveLength(0);
  });

  it("extracts multiple bare refs from a formula", () => {
    const refs = extractReferences("A1+B2+C3", "Sheet1");
    expect(refs).toHaveLength(3);
    const cellRefs = refs.map((r) => r.cellRef);
    expect(cellRefs).toContain("A1");
    expect(cellRefs).toContain("B2");
    expect(cellRefs).toContain("C3");
  });
});

describe("extractReferences – sheet-qualified refs", () => {
  it("extracts Sheet1!A1", () => {
    const refs = extractReferences("Sheet1!A1");
    expect(refs).toHaveLength(1);
    expect(refs[0]).toEqual({
      cellRef: "A1",
      formula: "Sheet1!A1",
      sheetName: "Sheet1",
    });
  });

  it("extracts Sheet1!A1:B10 range", () => {
    const refs = extractReferences("Sheet1!A1:B10");
    expect(refs).toHaveLength(1);
    expect(refs[0]).toEqual({
      cellRef: "A1:B10",
      formula: "Sheet1!A1:B10",
      sheetName: "Sheet1",
    });
  });

  it("qualified ref overrides contextSheet", () => {
    const refs = extractReferences("Sheet2!C5", "Sheet1");
    expect(refs).toHaveLength(1);
    expect(refs[0]?.sheetName).toBe("Sheet2");
  });

  it("extracts refs from both sheets in a cross-sheet formula", () => {
    const refs = extractReferences("Sheet1!A1+Sheet2!B2", "Default");
    expect(refs).toHaveLength(2);
    expect(refs[0]?.sheetName).toBe("Sheet1");
    expect(refs[1]?.sheetName).toBe("Sheet2");
  });
});

describe("extractReferences – quoted sheet names", () => {
  it("extracts 'Monthly Sales'!A1:B20", () => {
    const refs = extractReferences("'Monthly Sales'!A1:B20");
    expect(refs).toHaveLength(1);
    expect(refs[0]).toEqual({
      cellRef: "A1:B20",
      formula: "'Monthly Sales'!A1:B20",
      sheetName: "Monthly Sales",
    });
  });

  it("handles escaped '' inside quoted sheet name", () => {
    const refs = extractReferences("'O''Brien'!A1");
    expect(refs).toHaveLength(1);
    expect(refs[0]?.sheetName).toBe("O'Brien");
    expect(refs[0]?.cellRef).toBe("A1");
  });

  it("handles sheet name with special chars 'Q1 (2024)'!Z99", () => {
    const refs = extractReferences("'Q1 (2024)'!Z99");
    expect(refs).toHaveLength(1);
    expect(refs[0]?.sheetName).toBe("Q1 (2024)");
    expect(refs[0]?.cellRef).toBe("Z99");
  });
});

// ─── buildDefinedNameIndex ────────────────────────────────────────────────────

describe("buildDefinedNameIndex", () => {
  it("builds byName map for fast lookup", () => {
    const { index } = buildDefinedNameIndex([
      { name: "MyRange", refersTo: "Sheet1!$A$1" },
      { name: "Total", refersTo: "Sheet1!$A$1:$B$10" },
    ]);
    expect(index.byName.get("MyRange")?.refersTo).toBe("Sheet1!$A$1");
    expect(index.byName.get("Total")).toBeDefined();
    expect(index.byName.size).toBe(2);
  });

  it("extracts refs from refersTo expressions", () => {
    const { refs } = buildDefinedNameIndex([
      { name: "MyRange", refersTo: "Sheet1!$A$1" },
    ]);
    expect(refs.some((r) => r.cellRef === "$A$1" && r.sheetName === "Sheet1")).toBe(true);
  });

  it("returns empty index for empty input", () => {
    const { index, refs } = buildDefinedNameIndex([]);
    expect(index.byName.size).toBe(0);
    expect(refs).toHaveLength(0);
  });
});
