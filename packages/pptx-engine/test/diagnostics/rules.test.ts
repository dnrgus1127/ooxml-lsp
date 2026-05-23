import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalPptx,
  brokenPptxLayoutRef,
} from "@ooxml-tools/test-fixtures";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import { InheritanceResolver } from "../../src/inheritance/resolver.js";
import {
  missingInheritanceLinks,
  sldIdLstMismatch,
  duplicatePlaceholderIdx,
  themeColorMissing,
  drawingChartRelMissing,
  placeholderTypeMismatch,
} from "../../src/diagnostics/rules.js";

// ─── missingInheritanceLinks ──────────────────────────────────────────────────

describe("missingInheritanceLinks", () => {
  it("returns no diagnostics for a fully-resolved chain", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const chain = resolver.resolveSlideChain("ppt/slides/slide1.xml");
    expect(chain).toBeDefined();
    const diags = missingInheritanceLinks("ppt/slides/slide1.xml", chain!);
    expect(diags).toHaveLength(0);
  });

  it("emits PPTX001 for broken layout ref", async () => {
    const { pkg } = await loadPackage(brokenPptxLayoutRef());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const chain = resolver.resolveSlideChain("ppt/slides/slide1.xml");
    expect(chain).toBeDefined();
    const diags = missingInheritanceLinks("ppt/slides/slide1.xml", chain!);
    expect(diags.some((d) => d.code === "PPTX001")).toBe(true);
    expect(diags[0]?.partPath).toBe("ppt/slides/slide1.xml");
  });
});

// ─── sldIdLstMismatch ─────────────────────────────────────────────────────────

describe("sldIdLstMismatch", () => {
  it("returns no diagnostics for valid presentation", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const diags = sldIdLstMismatch(graph);
    expect(diags).toHaveLength(0);
  });

  it("emits PPTX004 when slideOrder has a path absent from slides map", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    // Manually inject a ghost entry into slideOrder
    const modifiedGraph = {
      ...graph,
      presentationPart: {
        ...graph.presentationPart,
        slideOrder: [
          ...graph.presentationPart.slideOrder,
          "ppt/slides/ghost.xml",
        ],
      },
    };
    const diags = sldIdLstMismatch(modifiedGraph);
    expect(diags.some((d) => d.code === "PPTX004")).toBe(true);
  });
});

// ─── duplicatePlaceholderIdx ──────────────────────────────────────────────────

describe("duplicatePlaceholderIdx", () => {
  it("returns no diagnostics for valid slide", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const diags = duplicatePlaceholderIdx(graph.slides);
    expect(diags).toHaveLength(0);
  });
});

// ─── themeColorMissing ────────────────────────────────────────────────────────

describe("themeColorMissing", () => {
  it("returns no diagnostics when theme has all required keys", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const diags = themeColorMissing(graph.themes);
    expect(diags).toHaveLength(0);
  });

  it("emits PPTX006 when a required key is missing", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    // Build a mutated themes map with a key removed
    const themesWithMissing = new Map(graph.themes);
    for (const [path, theme] of graph.themes) {
      const prunedScheme = new Map(theme.clrScheme);
      prunedScheme.delete("accent6");
      themesWithMissing.set(path, { ...theme, clrScheme: prunedScheme });
    }
    const diags = themeColorMissing(themesWithMissing);
    expect(diags.some((d) => d.code === "PPTX006")).toBe(true);
  });
});

// ─── drawingChartRelMissing ───────────────────────────────────────────────────

describe("drawingChartRelMissing", () => {
  it("returns no diagnostics for valid minimal pptx (no drawings)", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const diags = drawingChartRelMissing(graph);
    expect(diags).toHaveLength(0);
  });
});

// ─── placeholderTypeMismatch ──────────────────────────────────────────────────

describe("placeholderTypeMismatch", () => {
  it("returns no diagnostics for valid minimal pptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const diags = placeholderTypeMismatch(graph.slides, resolver);
    expect(diags).toHaveLength(0);
  });
});
