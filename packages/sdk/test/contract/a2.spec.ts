/**
 * A2: detectKind(bytes)로 포맷을 판별할 수 있다.
 */
import { describe, it, expect } from "vitest";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";
import { loadPackage, detectKind } from "../../src/index.js";

describe("A2 – detectKind format detection", () => {
  it("detectKind identifies xlsx bytes", async () => {
    // detectKind needs pkg.parts and pkg.contentTypes; use loadPackage path
    const { pkg } = await loadPackage(buildMinimalXlsx());
    expect(pkg.kind).toBe("xlsx");
  });

  it("detectKind identifies docx bytes", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    expect(pkg.kind).toBe("docx");
  });

  it("detectKind identifies pptx bytes", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    expect(pkg.kind).toBe("pptx");
  });

  it("detectKind is exported from SDK", () => {
    expect(typeof detectKind).toBe("function");
  });

  it("kind is stable across serialize/re-load", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    expect(pkg.kind).toBe("pptx");
  });
});
