import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalDocx,
  buildDocxWithStyleAndComment,
  brokenDocxStyleId,
} from "@ooxml-tools/test-fixtures";
import { analyzeDocx } from "../src/analyze.js";

describe("analyzeDocx – graph assembly", () => {
  it("returns document partPath from minimal docx", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { graph } = analyzeDocx(pkg);
    expect(graph.document.partPath).toBe("word/document.xml");
  });

  it("populates styleIndex from styles.xml", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { graph } = analyzeDocx(pkg);
    expect(graph.styleIndex.byId.has("Normal")).toBe(true);
  });

  it("populates numberingIndex from numbering.xml", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const { graph } = analyzeDocx(pkg);
    expect(graph.numberingIndex.numInstances.has(1)).toBe(true);
  });

  it("populates commentIndex from comments.xml", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const { graph } = analyzeDocx(pkg);
    expect(graph.commentIndex.byId.has(1)).toBe(true);
    expect(graph.commentIndex.byId.get(1)?.author).toBe("Test Author");
  });

  it("headerFooters is empty when no header/footer parts exist", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { graph } = analyzeDocx(pkg);
    expect(graph.headerFooters).toHaveLength(0);
  });

  it("document.sections has at least one entry for docx with sectPr", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const { graph } = analyzeDocx(pkg);
    expect(graph.document.sections.length).toBeGreaterThanOrEqual(1);
  });
});

describe("analyzeDocx – diagnostics", () => {
  it("returns no diagnostics for minimal valid docx", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const { diagnostics } = analyzeDocx(pkg);
    expect(diagnostics).toHaveLength(0);
  });

  it("returns no diagnostics for full docx with valid refs", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const { diagnostics } = analyzeDocx(pkg);
    expect(diagnostics).toHaveLength(0);
  });

  it("emits OXML003 for broken style reference", async () => {
    const { pkg } = await loadPackage(brokenDocxStyleId());
    const { diagnostics } = analyzeDocx(pkg);
    expect(diagnostics.some((d) => d.code === "OXML003")).toBe(true);
  });

  it("OXML003 diagnostic mentions the missing styleId", async () => {
    const { pkg } = await loadPackage(brokenDocxStyleId());
    const { diagnostics } = analyzeDocx(pkg);
    const d = diagnostics.find((d) => d.code === "OXML003");
    expect(d?.message).toContain("GHOST_STYLE_DOES_NOT_EXIST");
  });
});
