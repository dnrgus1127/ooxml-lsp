/**
 * A3: SDK만 사용해 포맷별 semantic graph와 part 목록을 조회할 수 있다.
 */
import { describe, it, expect } from "vitest";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";
import {
  loadPackage,
  analyzeWorkbook,
  analyzeDocx,
  analyzePptx,
} from "../../src/index.js";

describe("A3 – semantic graph and part listing per kind", () => {
  // ─── xlsx ──────────────────────────────────────────────────────────────────

  it("xlsx: analyzeWorkbook returns graph with sheets", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.sheets).toBeDefined();
    expect(graph.sheets.length).toBeGreaterThan(0);
  });

  it("xlsx: part listing accessible via pkg.parts", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    expect(pkg.parts.has("xl/workbook.xml")).toBe(true);
    expect(pkg.parts.has("xl/worksheets/sheet1.xml")).toBe(true);
  });

  it("xlsx: worksheets map populated", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(graph.worksheets.size).toBeGreaterThan(0);
  });

  // ─── docx ──────────────────────────────────────────────────────────────────

  it("docx: analyzeDocx returns graph with document part", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { graph } = analyzeDocx(pkg);
    expect(graph.document).toBeDefined();
  });

  it("docx: part listing accessible via pkg.parts", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    expect(pkg.parts.has("word/document.xml")).toBe(true);
  });

  it("docx: styleIndex populated", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { graph } = analyzeDocx(pkg);
    expect(graph.styleIndex).toBeDefined();
  });

  // ─── pptx ──────────────────────────────────────────────────────────────────

  it("pptx: analyzePptx returns graph with slides map", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { graph } = analyzePptx(pkg);
    expect(graph.slides).toBeDefined();
    expect(graph.slides.size).toBeGreaterThan(0);
  });

  it("pptx: part listing accessible via pkg.parts", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    expect(pkg.parts.has("ppt/presentation.xml")).toBe(true);
  });

  it("pptx: themes map populated", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { graph } = analyzePptx(pkg);
    expect(graph.themes.size).toBeGreaterThan(0);
  });
});
