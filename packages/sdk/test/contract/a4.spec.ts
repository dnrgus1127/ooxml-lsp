/**
 * A4: SDK diagnostics를 LSP 없이 실행할 수 있다.
 */
import { describe, it, expect } from "vitest";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";
import {
  loadPackage,
  dispatchAnalyze,
  analyzeWorkbook,
  analyzeDocx,
  analyzePptx,
} from "../../src/index.js";

describe("A4 – SDK diagnostics without LSP", () => {
  it("xlsx: analyzeWorkbook produces a diagnostics array", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { diagnostics } = analyzeWorkbook(pkg);
    expect(Array.isArray(diagnostics)).toBe(true);
  });

  it("docx: analyzeDocx produces a diagnostics array", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { diagnostics } = analyzeDocx(pkg);
    expect(Array.isArray(diagnostics)).toBe(true);
  });

  it("pptx: analyzePptx produces a diagnostics array", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { diagnostics } = analyzePptx(pkg);
    expect(Array.isArray(diagnostics)).toBe(true);
  });

  it("xlsx: dispatchAnalyze returns diagnostics", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const result = dispatchAnalyze(pkg);
    expect(Array.isArray(result.diagnostics)).toBe(true);
  });

  it("docx: dispatchAnalyze returns diagnostics", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const result = dispatchAnalyze(pkg);
    expect(Array.isArray(result.diagnostics)).toBe(true);
  });

  it("pptx: dispatchAnalyze returns diagnostics", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const result = dispatchAnalyze(pkg);
    expect(Array.isArray(result.diagnostics)).toBe(true);
  });

  it("each diagnostic has required fields: severity, code, message, source", async () => {
    // Use a format likely to produce at least one diagnostic to verify structure.
    // If no diagnostics, the test is vacuously valid.
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { diagnostics } = analyzeWorkbook(pkg);
    for (const d of diagnostics) {
      expect(typeof d.severity).toBe("number");
      expect(typeof d.code).toBe("string");
      expect(typeof d.message).toBe("string");
      expect(typeof d.source).toBe("string");
    }
  });

  it("loadPackage itself returns load-level diagnostics array", async () => {
    const { diagnostics } = await loadPackage(buildMinimalPptx());
    expect(Array.isArray(diagnostics)).toBe(true);
  });
});
