import { describe, expect, it } from "vitest";
import { NumberingIndex } from "../../src/numbering/index.js";
import type { AbstractNum, NumInstance } from "../../src/types.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const ABSTRACT_DECIMAL: AbstractNum = {
  abstractNumId: 0,
  levels: [
    { ilvl: 0, numFmt: "decimal", lvlText: "%1.", start: 1 },
    { ilvl: 1, numFmt: "lowerLetter", lvlText: "%2)", start: 1 },
  ],
};

const ABSTRACT_BULLET: AbstractNum = {
  abstractNumId: 1,
  levels: [{ ilvl: 0, numFmt: "bullet", lvlText: "•", start: 1 }],
};

const NUM1: NumInstance = {
  numId: 1,
  abstractNumId: 0,
  levelOverrides: [],
};

const NUM2_OVERRIDE: NumInstance = {
  numId: 2,
  abstractNumId: 1,
  levelOverrides: [{ ilvl: 0, startOverride: 5 }],
};

// ─── Index lookup ─────────────────────────────────────────────────────────────

describe("NumberingIndex – lookup maps", () => {
  it("stores abstractNums by abstractNumId", () => {
    const idx = NumberingIndex.from(
      [ABSTRACT_DECIMAL, ABSTRACT_BULLET],
      [NUM1],
    );
    expect(idx.abstractNums.get(0)).toBe(ABSTRACT_DECIMAL);
    expect(idx.abstractNums.get(1)).toBe(ABSTRACT_BULLET);
  });

  it("stores numInstances by numId", () => {
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [NUM1]);
    expect(idx.numInstances.get(1)).toBe(NUM1);
  });
});

// ─── resolve ─────────────────────────────────────────────────────────────────

describe("NumberingIndex.resolve", () => {
  it("resolves level from abstractNum when no override", () => {
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [NUM1]);
    const level = idx.resolve(1, 0);
    expect(level).toBeDefined();
    expect(level?.numFmt).toBe("decimal");
    expect(level?.start).toBe(1);
  });

  it("resolves second level", () => {
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [NUM1]);
    const level = idx.resolve(1, 1);
    expect(level?.numFmt).toBe("lowerLetter");
  });

  it("defaults to ilvl 0 when ilvl not provided", () => {
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [NUM1]);
    const level = idx.resolve(1);
    expect(level?.numFmt).toBe("decimal");
  });

  it("applies startOverride from lvlOverride", () => {
    const idx = NumberingIndex.from(
      [ABSTRACT_BULLET],
      [NUM2_OVERRIDE],
    );
    const level = idx.resolve(2, 0);
    expect(level).toBeDefined();
    // startOverride replaces the base start value
    expect(level?.start).toBe(5);
  });

  it("returns undefined for unknown numId", () => {
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [NUM1]);
    expect(idx.resolve(99, 0)).toBeUndefined();
  });

  it("returns undefined for unknown ilvl", () => {
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [NUM1]);
    expect(idx.resolve(1, 9)).toBeUndefined();
  });

  it("returns undefined when abstractNum is missing", () => {
    const danglingNum: NumInstance = {
      numId: 3,
      abstractNumId: 99, // doesn't exist
      levelOverrides: [],
    };
    const idx = NumberingIndex.from([ABSTRACT_DECIMAL], [danglingNum]);
    expect(idx.resolve(3, 0)).toBeUndefined();
  });
});
