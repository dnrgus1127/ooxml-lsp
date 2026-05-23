import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalPptx,
  brokenPptxLayoutRef,
} from "@ooxml-tools/test-fixtures";
import { analyzePptx } from "../src/analyze.js";

describe("analyzePptx", () => {
  it("returns graph with slides map from minimal pptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { graph } = analyzePptx(pkg);
    expect(graph.slides.size).toBe(1);
    expect(graph.slides.has("ppt/slides/slide1.xml")).toBe(true);
  });

  it("populates slideLayouts, slideMasters, themes", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { graph } = analyzePptx(pkg);
    expect(graph.slideLayouts.size).toBeGreaterThan(0);
    expect(graph.slideMasters.size).toBeGreaterThan(0);
    expect(graph.themes.size).toBeGreaterThan(0);
  });

  it("stores pkg.relationships in graph", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { graph } = analyzePptx(pkg);
    expect(graph.relationships).toBe(pkg.relationships);
  });

  it("returns empty diagnostics for a valid package", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const { diagnostics } = analyzePptx(pkg);
    expect(Array.isArray(diagnostics)).toBe(true);
    expect(diagnostics).toHaveLength(0);
  });

  it("emits PPTX001 for broken layout reference", async () => {
    const { pkg } = await loadPackage(brokenPptxLayoutRef());
    const { diagnostics } = analyzePptx(pkg);
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics.some((d) => d.code === "PPTX001")).toBe(true);
  });
});
