import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx, buildPptxWithDrawing } from "@ooxml-tools/test-fixtures";
import { buildChartIndex } from "../../src/charts/index.js";

// ─── minimal pptx (no charts) ─────────────────────────────────────────────────

describe("buildChartIndex – no charts", () => {
  it("returns empty map when slide has no chart relationships", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const index = buildChartIndex(pkg, ["ppt/slides/slide1.xml"]);
    expect(index.size).toBe(0);
  });
});

// ─── pptx with chart ──────────────────────────────────────────────────────────

describe("buildChartIndex – with chart", () => {
  it("indexes chart1.xml with 2 series and 2 range refs", async () => {
    const { pkg } = await loadPackage(buildPptxWithDrawing());
    const index = buildChartIndex(pkg, ["ppt/slides/slide1.xml"]);

    expect(index.size).toBe(1);
    const ref = index.get("ppt/charts/chart1.xml");
    expect(ref).toBeDefined();
    expect(ref?.partPath).toBe("ppt/charts/chart1.xml");
    expect(ref?.sourceDrawing).toBe("ppt/slides/slide1.xml");
    expect(ref?.seriesCount).toBe(2);
    expect(ref?.rangeRefs).toEqual([
      "Sheet1!$A$1:$A$5",
      "Sheet1!$B$1:$B$5",
    ]);
  });

  it("returns empty map when given no source paths", async () => {
    const { pkg } = await loadPackage(buildPptxWithDrawing());
    const index = buildChartIndex(pkg, []);
    expect(index.size).toBe(0);
  });
});
