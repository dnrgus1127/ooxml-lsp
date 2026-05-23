import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";
import { serializePackage } from "../src/serialize.js";

describe("serializePackage", () => {
  it("no-op roundtrip preserves same part paths for xlsx", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const serialized = serializePackage(pkg);
    expect(serialized).toBeInstanceOf(Uint8Array);
    expect(serialized.length).toBeGreaterThan(0);

    const { pkg: reloaded } = await loadPackage(serialized.buffer);
    const origPaths = [...pkg.parts.keys()].sort();
    const newPaths = [...reloaded.parts.keys()].sort();
    expect(newPaths).toEqual(origPaths);
  });

  it("no-op roundtrip preserves same part paths for docx", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const serialized = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(serialized.buffer);
    const origPaths = [...pkg.parts.keys()].sort();
    const newPaths = [...reloaded.parts.keys()].sort();
    expect(newPaths).toEqual(origPaths);
  });

  it("no-op roundtrip preserves same part paths for pptx", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const serialized = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(serialized.buffer);
    const origPaths = [...pkg.parts.keys()].sort();
    const newPaths = [...reloaded.parts.keys()].sort();
    expect(newPaths).toEqual(origPaths);
  });

  it("output is a valid ZIP (starts with PK signature)", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const serialized = serializePackage(pkg);
    // ZIP local file header signature: 0x04034b50 (little-endian: 50 4B 03 04)
    expect(serialized[0]).toBe(0x50);
    expect(serialized[1]).toBe(0x4b);
  });

  it("entry order is stable (sorted by path)", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const a = serializePackage(pkg);
    const b = serializePackage(pkg);
    expect(a).toEqual(b);
  });
});
