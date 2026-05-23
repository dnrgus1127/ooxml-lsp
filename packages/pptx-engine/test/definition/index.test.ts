import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx } from "@ooxml-tools/test-fixtures";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import {
  definitionOfLayout,
  definitionOfMaster,
  definitionOfTheme,
} from "../../src/definition/index.js";

describe("definitionOfLayout", () => {
  it("returns layout part path for slide1", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfLayout(graph, "ppt/slides/slide1.xml");
    expect(result).toBeDefined();
    expect(result?.partPath).toMatch(/slideLayouts/);
  });

  it("returns undefined for unknown slide", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfLayout(graph, "ppt/slides/noSuch.xml");
    expect(result).toBeUndefined();
  });
});

describe("definitionOfMaster", () => {
  it("returns master part path for a layout", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const layouts = [...graph.slideLayouts.keys()];
    const firstLayout = layouts[0];
    expect(firstLayout).toBeDefined();
    const result = definitionOfMaster(graph, firstLayout!);
    expect(result).toBeDefined();
    expect(result?.partPath).toMatch(/slideMasters/);
  });

  it("returns undefined for unknown layout path", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const result = definitionOfMaster(graph, "ppt/slideLayouts/noSuch.xml");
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
