import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx, buildPptxWithDrawing } from "@ooxml-tools/test-fixtures";
import { buildDrawingIndex } from "../../src/drawings/index.js";

// ─── minimal pptx (no drawings) ───────────────────────────────────────────────

describe("buildDrawingIndex – no drawings", () => {
  it("returns empty map when slide has no drawing relationships", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const index = buildDrawingIndex(pkg, ["ppt/slides/slide1.xml"]);
    expect(index.size).toBe(0);
  });
});

// ─── pptx with drawing ────────────────────────────────────────────────────────

describe("buildDrawingIndex – with drawing", () => {
  it("indexes drawing1.xml with sourceSlide and 2 hosted shapes", async () => {
    const { pkg } = await loadPackage(buildPptxWithDrawing());
    const index = buildDrawingIndex(pkg, ["ppt/slides/slide1.xml"]);

    expect(index.size).toBe(1);
    const ref = index.get("ppt/drawings/drawing1.xml");
    expect(ref).toBeDefined();
    expect(ref?.partPath).toBe("ppt/drawings/drawing1.xml");
    expect(ref?.sourceSlide).toBe("ppt/slides/slide1.xml");
    expect(ref?.hostedShapes).toBe(2);
  });

  it("returns empty map when given no slide paths", async () => {
    const { pkg } = await loadPackage(buildPptxWithDrawing());
    const index = buildDrawingIndex(pkg, []);
    expect(index.size).toBe(0);
  });
});
