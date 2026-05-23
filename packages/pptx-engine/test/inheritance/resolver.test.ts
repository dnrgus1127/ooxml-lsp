import { describe, it, expect } from "vitest";
import { loadPackage, RelationshipGraph } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx } from "@ooxml-tools/test-fixtures";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import { InheritanceResolver } from "../../src/inheritance/resolver.js";
import type {
  PresentationGraph,
  SlideInfo,
  SlideLayoutInfo,
  SlideMasterInfo,
  ThemeInfo,
} from "../../src/types.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Build a minimal synthetic PresentationGraph for unit-testing the resolver. */
function buildSyntheticGraph(): PresentationGraph {
  const slide: SlideInfo = {
    partPath: "ppt/slides/slide1.xml",
    relationshipId: "rId2",
    layoutPartPath: "ppt/slideLayouts/slideLayout1.xml",
    placeholders: [{ source: "slide", type: "title" }],
    shapes: [],
  };

  const layout: SlideLayoutInfo = {
    partPath: "ppt/slideLayouts/slideLayout1.xml",
    type: "titleContent",
    masterPartPath: "ppt/slideMasters/slideMaster1.xml",
    placeholders: [
      { source: "layout", type: "title" },
      { source: "layout", type: "body", idx: 1 },
    ],
  };

  const master: SlideMasterInfo = {
    partPath: "ppt/slideMasters/slideMaster1.xml",
    themePartPath: "ppt/theme/theme1.xml",
    placeholders: [
      { source: "master", type: "title" },
      { source: "master", type: "body", idx: 1 },
      { source: "master", type: "dt", idx: 10 },
    ],
  };

  const theme: ThemeInfo = {
    partPath: "ppt/theme/theme1.xml",
    clrScheme: new Map([
      ["accent1", "#4472C4"],
      ["dk1", "#000000"],
    ]),
    fontScheme: { major: "Calibri Light", minor: "Calibri" },
  };

  return {
    presentationPart: {
      partPath: "ppt/presentation.xml",
      slideOrder: ["ppt/slides/slide1.xml"],
    },
    slides: new Map([["ppt/slides/slide1.xml", slide]]),
    slideLayouts: new Map([["ppt/slideLayouts/slideLayout1.xml", layout]]),
    slideMasters: new Map([["ppt/slideMasters/slideMaster1.xml", master]]),
    themes: new Map([["ppt/theme/theme1.xml", theme]]),
    drawings: new Map(),
    charts: new Map(),
    relationships: new RelationshipGraph(),
  };
}

// ─── resolveSlideChain – minimal pptx fixture ─────────────────────────────────

describe("InheritanceResolver – resolveSlideChain (minimal pptx)", () => {
  it("resolves all 4 chain steps from buildMinimalPptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);

    const chain = resolver.resolveSlideChain("ppt/slides/slide1.xml");

    expect(chain).toBeDefined();
    expect(chain?.slide.partPath).toBe("ppt/slides/slide1.xml");
    expect(chain?.layout?.partPath).toBe("ppt/slideLayouts/slideLayout1.xml");
    expect(chain?.master?.partPath).toBe("ppt/slideMasters/slideMaster1.xml");
    expect(chain?.theme?.partPath).toBe("ppt/theme/theme1.xml");
    expect(chain?.missingLinks).toHaveLength(0);
  });

  it("returns undefined for unknown slide partPath", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);

    expect(resolver.resolveSlideChain("ppt/slides/NOPE.xml")).toBeUndefined();
  });
});

// ─── resolveThemeColor ────────────────────────────────────────────────────────

describe("InheritanceResolver – resolveThemeColor", () => {
  it("returns hex color for accent1 via minimal pptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);

    const color = resolver.resolveThemeColor("ppt/slides/slide1.xml", "accent1");
    expect(color).toBe("#4472C4");
  });

  it("returns undefined for unknown key", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);

    expect(resolver.resolveThemeColor("ppt/slides/slide1.xml", "noSuchKey")).toBeUndefined();
  });
});

// ─── resolveSlideChain – broken layout ref ────────────────────────────────────

describe("InheritanceResolver – broken layout ref", () => {
  it("reports missingLink when layoutPartPath is broken", () => {
    const graph = buildSyntheticGraph();

    // Replace the slide's layoutPartPath with a broken reference
    const original = graph.slides.get("ppt/slides/slide1.xml")!;
    graph.slides.set("ppt/slides/slide1.xml", {
      ...original,
      layoutPartPath: "ppt/slideLayouts/MISSING.xml",
    });

    const resolver = new InheritanceResolver(graph);
    const chain = resolver.resolveSlideChain("ppt/slides/slide1.xml");

    expect(chain).toBeDefined();
    expect(chain?.layout).toBeUndefined();
    expect(chain?.missingLinks).toHaveLength(1);
    expect(chain?.missingLinks[0]?.step).toBe("layout");
    expect(chain?.missingLinks[0]?.partPath).toBe("ppt/slideLayouts/MISSING.xml");
  });
});

// ─── matchPlaceholder ─────────────────────────────────────────────────────────

describe("InheritanceResolver – matchPlaceholder", () => {
  it("matches title placeholder to layout by type", () => {
    const graph = buildSyntheticGraph();
    const resolver = new InheritanceResolver(graph);

    const slide = graph.slides.get("ppt/slides/slide1.xml")!;
    const titlePh = slide.placeholders[0]!;

    const match = resolver.matchPlaceholder("ppt/slides/slide1.xml", titlePh);
    expect(match.layout?.type).toBe("title");
    expect(match.layout?.source).toBe("layout");
  });

  it("falls back to master when layout does not have the placeholder", () => {
    const graph = buildSyntheticGraph();

    // Remove title from layout placeholders so master fallback is needed
    const layout = graph.slideLayouts.get("ppt/slideLayouts/slideLayout1.xml")!;
    graph.slideLayouts.set("ppt/slideLayouts/slideLayout1.xml", {
      ...layout,
      placeholders: [{ source: "layout", type: "body", idx: 1 }],
    });

    const resolver = new InheritanceResolver(graph);
    const slidePh = { source: "slide" as const, type: "title" };

    const match = resolver.matchPlaceholder("ppt/slides/slide1.xml", slidePh);
    expect(match.layout).toBeUndefined();
    expect(match.master?.type).toBe("title");
    expect(match.master?.source).toBe("master");
  });

  it("matches by idx when type is absent", () => {
    const graph = buildSyntheticGraph();
    const resolver = new InheritanceResolver(graph);

    const bodyPh = { source: "slide" as const, idx: 1 };
    const match = resolver.matchPlaceholder("ppt/slides/slide1.xml", bodyPh);
    expect(match.layout?.idx).toBe(1);
  });
});
