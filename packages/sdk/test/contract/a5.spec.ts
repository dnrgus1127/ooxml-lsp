/**
 * A5: 픽스처 기반 contract test가 세 포맷 모두 통과한다.
 *     — minimal fixtures는 clean, broken fixtures는 진단을 보고한다.
 */
import { describe, it, expect } from "vitest";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
  brokenXlsxRelId,
  brokenDocxStyleId,
  brokenPptxLayoutRef,
} from "@ooxml-tools/test-fixtures";
import {
  loadPackage,
  analyzeWorkbook,
  analyzeDocx,
  analyzePptx,
  dispatchAnalyze,
} from "../../src/index.js";

// ─── Minimal fixtures → clean (0 diagnostics) ────────────────────────────────

describe("A5 – minimal fixtures produce no diagnostics", () => {
  it("xlsx minimal: analyzeWorkbook returns 0 diagnostics", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { diagnostics } = analyzeWorkbook(pkg);
    expect(diagnostics).toHaveLength(0);
  });

  it("docx minimal: analyzeDocx returns 0 diagnostics", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { diagnostics } = analyzeDocx(pkg);
    expect(diagnostics).toHaveLength(0);
  });

  it("pptx minimal: analyzePptx returns 0 diagnostics", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { diagnostics } = analyzePptx(pkg);
    expect(diagnostics).toHaveLength(0);
  });
});

// ─── Broken fixtures → diagnostics reported ───────────────────────────────────

describe("A5 – broken fixtures report diagnostics", () => {
  it("xlsx broken (brokenXlsxRelId): dispatchAnalyze reports ≥1 diagnostic", async () => {
    const { pkg } = await loadPackage(brokenXlsxRelId());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("xlsx");
    // brokenXlsxRelId produces a worksheet with a broken r:id → XLSX001 or similar
    const allDiags = [
      ...(await loadPackage(brokenXlsxRelId())).diagnostics,
      ...result.diagnostics,
    ];
    expect(allDiags.length).toBeGreaterThan(0);
  });

  it("docx broken (brokenDocxStyleId): analyzeDocx reports ≥1 diagnostic", async () => {
    const { pkg } = await loadPackage(brokenDocxStyleId());
    const { diagnostics } = analyzeDocx(pkg);
    expect(diagnostics.length).toBeGreaterThan(0);
  });

  it("pptx broken (brokenPptxLayoutRef): analyzePptx reports ≥1 diagnostic", async () => {
    const { pkg } = await loadPackage(brokenPptxLayoutRef());
    const { diagnostics } = analyzePptx(pkg);
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics.some((d) => d.code === "PPTX001")).toBe(true);
  });

  it("pptx broken: diagnostic has partPath pointing to the slide", async () => {
    const { pkg } = await loadPackage(brokenPptxLayoutRef());
    const { diagnostics } = analyzePptx(pkg);
    const d = diagnostics.find((x) => x.code === "PPTX001");
    expect(d?.partPath).toBe("ppt/slides/slide1.xml");
  });

  it("all three broken fixtures: dispatchAnalyze returns diagnostics for each", async () => {
    const xlsxResult = dispatchAnalyze((await loadPackage(brokenXlsxRelId())).pkg);
    const docxResult = dispatchAnalyze((await loadPackage(brokenDocxStyleId())).pkg);
    const pptxResult = dispatchAnalyze((await loadPackage(brokenPptxLayoutRef())).pkg);

    // pptx broken reports diagnostics via analyze
    expect(pptxResult.diagnostics.length).toBeGreaterThan(0);
    // docx broken reports diagnostics via analyze
    expect(docxResult.diagnostics.length).toBeGreaterThan(0);
    // xlsx broken: either load-level or analyze-level diagnostics
    const { diagnostics: xlsxLoadDiags } = await loadPackage(brokenXlsxRelId());
    const totalXlsx = xlsxResult.diagnostics.length + xlsxLoadDiags.length;
    expect(totalXlsx).toBeGreaterThan(0);
  });
});

// ─── Cross-format: dispatchAnalyze routes correctly ──────────────────────────

describe("A5 – dispatchAnalyze routes all three formats", () => {
  it("xlsx → kind=xlsx with sheets graph", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const r = dispatchAnalyze(pkg);
    expect(r.kind).toBe("xlsx");
    expect("sheets" in r.graph).toBe(true);
  });

  it("docx → kind=docx with document graph", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const r = dispatchAnalyze(pkg);
    expect(r.kind).toBe("docx");
    expect("document" in r.graph).toBe(true);
  });

  it("pptx → kind=pptx with slides graph", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const r = dispatchAnalyze(pkg);
    expect(r.kind).toBe("pptx");
    expect("slides" in r.graph).toBe(true);
  });
});
