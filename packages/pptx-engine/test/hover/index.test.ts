import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx } from "@ooxml-tools/test-fixtures";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import { InheritanceResolver } from "../../src/inheritance/resolver.js";
import {
  hoverThemeColor,
  hoverSlideInfo,
} from "../../src/hover/index.js";

describe("hoverThemeColor", () => {
  it("returns hex string for accent1 on slide1", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const color = hoverThemeColor(graph, resolver, "ppt/slides/slide1.xml", "accent1");
    expect(color).toBe("#4472C4");
  });

  it("resolves alias bg1 to lt1 value", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const color = hoverThemeColor(graph, resolver, "ppt/slides/slide1.xml", "bg1");
    expect(color).toBe("#FFFFFF");
  });

  it("returns undefined for unknown slide", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);
    const color = hoverThemeColor(graph, resolver, "ppt/slides/noSuchSlide.xml", "accent1");
    expect(color).toBeUndefined();
  });
});

describe("hoverSlideInfo", () => {
  it("returns order index 0 for slide1 in minimal pptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const info = hoverSlideInfo(graph, "ppt/slides/slide1.xml");
    expect(info).toBeDefined();
    expect(info?.slideIndex).toBe(0);
    expect(info?.slideCount).toBe(1);
  });

  it("returns undefined for unknown slide path", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const info = hoverSlideInfo(graph, "ppt/slides/noSuchSlide.xml");
    expect(info).toBeUndefined();
  });
});
