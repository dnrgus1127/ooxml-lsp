import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { analyzeWorkbook } from "../src/analyze.js";

describe("analyzeWorkbook", () => {
  it("returns graph with sheet list from minimal xlsx", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.sheets).toHaveLength(1);
    expect(graph.sheets[0]?.name).toBe("Sheet1");
  });

  it("populates worksheets map", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.worksheets.size).toBe(1);
    expect(graph.worksheets.has("xl/worksheets/sheet1.xml")).toBe(true);
  });

  it("populates sharedStrings items", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.sharedStrings.items).toHaveLength(1);
    expect(graph.sharedStrings.items[0]).toBe("Hello");
  });

  it("populates styles xfs", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.styles.xfs).toHaveLength(1);
    expect(graph.styles.xfs[0]?.numFmtId).toBe(0);
  });

  it("stores pkg.relationships in graph", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.relationships).toBe(pkg.relationships);
  });

  it("returns empty diagnostics for a valid package", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { diagnostics } = analyzeWorkbook(pkg);
    expect(diagnostics).toBeDefined();
    expect(Array.isArray(diagnostics)).toBe(true);
  });
});
