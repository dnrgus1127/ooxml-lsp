import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { analyzeWorkbook } from "../../src/analyze.js";
import {
  hoverSharedString,
  hoverStyle,
  hoverFormula,
} from "../../src/hover/index.js";

describe("hoverSharedString", () => {
  it("returns the string value for index 0", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(hoverSharedString(graph, 0)).toBe("Hello");
  });

  it("returns undefined for an out-of-range index", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(hoverSharedString(graph, 99)).toBeUndefined();
  });
});

describe("hoverStyle", () => {
  it("returns a style summary object for a valid index", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    const result = hoverStyle(graph, 0);
    expect(result).toBeDefined();
  });

  it("returns undefined for an out-of-range index", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(hoverStyle(graph, 99)).toBeUndefined();
  });
});

describe("hoverFormula", () => {
  it("returns references extracted from formula text", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    const result = hoverFormula(graph, "SUM(Sheet1!A1:B2)");
    expect(result.references.length).toBeGreaterThan(0);
    expect(result.references[0]?.sheetName).toBe("Sheet1");
  });

  it("returns empty references for a string-only formula", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(hoverFormula(graph, '"hello"').references).toHaveLength(0);
  });

  it("propagates contextSheet to bare cell references", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    const result = hoverFormula(graph, "A1+B2", "Sheet1");
    expect(result.references.every((r) => r.sheetName === "Sheet1")).toBe(true);
  });
});
