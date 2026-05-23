import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx } from "@ooxml-tools/test-fixtures";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import {
  definitionOfSlideLayout,
  definitionOfSlideMaster,
  definitionOfTheme,
  definitionOfThemeColorKey,
  definitionOfRelId,
} from "../../src/definition/index.js";

describe("definitionOfSlideLayout", () => {
  it("returns layout part path for slide1", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfSlideLayout(graph, "ppt/slides/slide1.xml");
    expect(result).toBeDefined();
    expect(result?.partPath).toMatch(/slideLayouts/);
  });

  it("returns undefined for unknown slide", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfSlideLayout(graph, "ppt/slides/noSuch.xml");
    expect(result).toBeUndefined();
  });
});

describe("definitionOfSlideMaster", () => {
  it("returns master part path for a layout", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const layouts = [...graph.slideLayouts.keys()];
    const firstLayout = layouts[0];
    expect(firstLayout).toBeDefined();
    const result = definitionOfSlideMaster(graph, firstLayout!);
    expect(result).toBeDefined();
    expect(result?.partPath).toMatch(/slideMasters/);
  });

  it("returns undefined for unknown layout path", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfSlideMaster(graph, "ppt/slideLayouts/noSuch.xml");
    expect(result).toBeUndefined();
  });
});

describe("definitionOfTheme", () => {
  it("returns theme part path for a master", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const masters = [...graph.slideMasters.keys()];
    const firstMaster = masters[0];
    expect(firstMaster).toBeDefined();
    const result = definitionOfTheme(graph, firstMaster!);
    expect(result).toBeDefined();
    expect(result?.partPath).toMatch(/theme/);
  });

  it("returns undefined for unknown master path", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfTheme(graph, "ppt/slideMasters/noSuch.xml");
    expect(result).toBeUndefined();
  });
});

describe("definitionOfThemeColorKey", () => {
  it("returns theme part path for an existing color key", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const themePartPath = [...graph.themes.keys()][0]!;
    const result = definitionOfThemeColorKey(graph, themePartPath, "accent1");
    expect(result).toBeDefined();
    expect(result?.partPath).toBe(themePartPath);
  });

  it("returns undefined for unknown color key", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const themePartPath = [...graph.themes.keys()][0]!;
    const result = definitionOfThemeColorKey(graph, themePartPath, "noSuchKey");
    expect(result).toBeUndefined();
  });

  it("returns undefined for unknown theme path", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfThemeColorKey(graph, "ppt/theme/noSuch.xml", "accent1");
    expect(result).toBeUndefined();
  });
});

describe("definitionOfRelId", () => {
  it("resolves rId1 from presentation.xml to a slide part", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const slide = graph.slides.get("ppt/slides/slide1.xml");
    expect(slide).toBeDefined();
    const result = definitionOfRelId(graph, "ppt/presentation.xml", slide!.relationshipId);
    expect(result).toBeDefined();
    expect(result?.targetPart).toBe("ppt/slides/slide1.xml");
  });

  it("returns undefined for unknown relId", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfRelId(graph, "ppt/presentation.xml", "rId999");
    expect(result).toBeUndefined();
  });
});
