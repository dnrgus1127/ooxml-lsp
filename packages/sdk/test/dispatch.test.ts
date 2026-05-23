import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";
import { dispatchAnalyze } from "../src/dispatch.js";

describe("dispatchAnalyze", () => {
  it("routes xlsx → analyzeWorkbook, returns kind=xlsx and graph with sheets", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("xlsx");
    expect(result.diagnostics).toBeDefined();
    expect(Array.isArray(result.diagnostics)).toBe(true);
    expect(result.graph).toBeDefined();
    // WorkbookGraph has a sheets array
    expect("sheets" in result.graph).toBe(true);
  });

  it("routes docx → analyzeDocx, returns kind=docx and document graph", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("docx");
    expect(result.graph).toBeDefined();
    // DocumentGraph has a document field
    expect("document" in result.graph).toBe(true);
  });

  it("routes pptx → analyzePptx, returns kind=pptx and presentation graph", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("pptx");
    expect(result.graph).toBeDefined();
    // PresentationGraph has a slides map
    expect("slides" in result.graph).toBe(true);
  });
});
