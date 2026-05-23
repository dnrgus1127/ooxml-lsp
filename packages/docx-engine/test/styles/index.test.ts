import { describe, expect, it } from "vitest";
import { StyleIndex } from "../../src/styles/index.js";
import type { StyleInfo } from "../../src/types.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const NORMAL: StyleInfo = {
  styleId: "Normal",
  type: "paragraph",
  name: "Normal",
  isDefault: true,
};

const BODY_TEXT: StyleInfo = {
  styleId: "BodyText",
  type: "paragraph",
  name: "Body Text",
  isDefault: false,
  basedOn: "Normal",
};

const HEADING1: StyleInfo = {
  styleId: "Heading1",
  type: "paragraph",
  name: "heading 1",
  isDefault: false,
  basedOn: "BodyText",
};

const STRONG: StyleInfo = {
  styleId: "Strong",
  type: "character",
  name: "Strong",
  isDefault: false,
};

// ─── byId lookup ──────────────────────────────────────────────────────────────

describe("StyleIndex.byId", () => {
  it("stores styles by styleId", () => {
    const idx = StyleIndex.from([NORMAL, HEADING1, STRONG]);
    expect(idx.byId.get("Normal")).toBe(NORMAL);
    expect(idx.byId.get("Heading1")).toBe(HEADING1);
    expect(idx.byId.get("Strong")).toBe(STRONG);
  });

  it("returns undefined for unknown id", () => {
    const idx = StyleIndex.from([NORMAL]);
    expect(idx.byId.get("Unknown")).toBeUndefined();
  });
});

// ─── resolve chain ────────────────────────────────────────────────────────────

describe("StyleIndex.resolveChain", () => {
  it("returns single-element chain for a root style", () => {
    const idx = StyleIndex.from([NORMAL]);
    expect(idx.resolveChain("Normal")).toEqual([NORMAL]);
  });

  it("returns chain from leaf to root", () => {
    const idx = StyleIndex.from([NORMAL, BODY_TEXT, HEADING1]);
    expect(idx.resolveChain("Heading1")).toEqual([HEADING1, BODY_TEXT, NORMAL]);
  });

  it("returns empty array for unknown styleId", () => {
    const idx = StyleIndex.from([NORMAL]);
    expect(idx.resolveChain("DoesNotExist")).toEqual([]);
  });

  it("handles a style whose basedOn points to an unknown style", () => {
    const orphan: StyleInfo = {
      styleId: "Orphan",
      type: "paragraph",
      name: "Orphan",
      isDefault: false,
      basedOn: "Missing",
    };
    const idx = StyleIndex.from([orphan]);
    // Should return just the orphan; missing parent is silently omitted
    expect(idx.resolveChain("Orphan")).toEqual([orphan]);
  });
});

// ─── cycle detection ──────────────────────────────────────────────────────────

describe("StyleIndex – cycle detection", () => {
  it("emits BASEDON_CYCLE diagnostic for a direct cycle (A → B → A)", () => {
    const cycleA: StyleInfo = {
      styleId: "CycleA",
      type: "paragraph",
      name: "Cycle A",
      isDefault: false,
      basedOn: "CycleB",
    };
    const cycleB: StyleInfo = {
      styleId: "CycleB",
      type: "paragraph",
      name: "Cycle B",
      isDefault: false,
      basedOn: "CycleA",
    };

    const { diagnostics } = StyleIndex.fromWithDiagnostics([cycleA, cycleB]);
    expect(diagnostics.some((d) => d.code === "OXML009")).toBe(true);
  });

  it("does not emit cycle diagnostic for a valid chain", () => {
    const { diagnostics } = StyleIndex.fromWithDiagnostics([
      NORMAL,
      BODY_TEXT,
      HEADING1,
    ]);
    expect(diagnostics).toHaveLength(0);
  });

  it("resolveChain stops at cycle boundary and returns partial chain", () => {
    const cycleA: StyleInfo = {
      styleId: "CycleA",
      type: "paragraph",
      name: "Cycle A",
      isDefault: false,
      basedOn: "CycleB",
    };
    const cycleB: StyleInfo = {
      styleId: "CycleB",
      type: "paragraph",
      name: "Cycle B",
      isDefault: false,
      basedOn: "CycleA",
    };

    const idx = StyleIndex.from([cycleA, cycleB]);
    const chain = idx.resolveChain("CycleA");
    // Should not loop infinitely; cycle is cut off
    expect(chain.length).toBeLessThanOrEqual(2);
  });
});
