import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalPptx } from "@ooxml-tools/test-fixtures";
import {
  resolveThemeColorKey,
  resolveThemeColorFromScheme,
  resolveSlideThemeColor,
} from "../../src/theme/colors.js";
import { buildPresentationGraph } from "../../src/graph/builder.js";
import { InheritanceResolver } from "../../src/inheritance/resolver.js";

// ─── resolveThemeColorKey ─────────────────────────────────────────────────────

describe("resolveThemeColorKey – alias normalisation", () => {
  it("resolves bg1 → lt1", () => {
    expect(resolveThemeColorKey("bg1")).toBe("lt1");
  });
  it("resolves bg2 → lt2", () => {
    expect(resolveThemeColorKey("bg2")).toBe("lt2");
  });
  it("resolves tx1 → dk1", () => {
    expect(resolveThemeColorKey("tx1")).toBe("dk1");
  });
  it("resolves tx2 → dk2", () => {
    expect(resolveThemeColorKey("tx2")).toBe("dk2");
  });
  it("resolves hyperlink → hlink", () => {
    expect(resolveThemeColorKey("hyperlink")).toBe("hlink");
  });
  it("resolves followedHyperlink → folHlink", () => {
    expect(resolveThemeColorKey("followedHyperlink")).toBe("folHlink");
  });
  it("returns canonical key unchanged", () => {
    expect(resolveThemeColorKey("accent1")).toBe("accent1");
    expect(resolveThemeColorKey("dk1")).toBe("dk1");
    expect(resolveThemeColorKey("hlink")).toBe("hlink");
  });
});

// ─── resolveThemeColorFromScheme ──────────────────────────────────────────────

describe("resolveThemeColorFromScheme", () => {
  it("looks up canonical key directly", () => {
    const scheme = new Map([["accent1", "#4472C4"]]);
    expect(resolveThemeColorFromScheme(scheme, "accent1")).toBe("#4472C4");
  });

  it("resolves alias bg1 to lt1 value", () => {
    const scheme = new Map([["lt1", "#FFFFFF"]]);
    expect(resolveThemeColorFromScheme(scheme, "bg1")).toBe("#FFFFFF");
  });

  it("returns undefined for unknown key", () => {
    const scheme = new Map([["accent1", "#4472C4"]]);
    expect(resolveThemeColorFromScheme(scheme, "noSuchKey")).toBeUndefined();
  });
});

// ─── resolveSlideThemeColor ───────────────────────────────────────────────────

describe("resolveSlideThemeColor", () => {
  it("resolves accent1 via InheritanceResolver", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);

    const color = resolveSlideThemeColor(
      resolver,
      "ppt/slides/slide1.xml",
      "accent1",
    );
    expect(color).toBe("#4472C4");
  });

  it("resolves alias bg1 → lt1 value via InheritanceResolver", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const graph = buildPresentationGraph(pkg);
    const resolver = new InheritanceResolver(graph);

    // lt1 in the minimal fixture is #FFFFFF
    const color = resolveSlideThemeColor(
      resolver,
      "ppt/slides/slide1.xml",
      "bg1",
    );
    expect(color).toBe("#FFFFFF");
  });
});
