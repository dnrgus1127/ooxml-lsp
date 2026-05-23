/**
 * A1: 기존 TypeScript 프로젝트에서 @ooxml-tools/sdk를 설치해
 *     세 포맷을 load / analyze / save 할 수 있다.
 */
import { describe, it, expect } from "vitest";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";
import {
  loadPackage,
  dispatchAnalyze,
  serializePackage,
} from "../../src/index.js";

describe("A1 – load / analyze / save cycle", () => {
  it("xlsx: load → dispatchAnalyze → serialize → re-load succeeds", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("xlsx");

    const bytes = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(bytes.buffer);
    expect(reloaded.kind).toBe("xlsx");
    expect(reloaded.parts.size).toBeGreaterThan(0);
  });

  it("docx: load → dispatchAnalyze → serialize → re-load succeeds", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("docx");

    const bytes = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(bytes.buffer);
    expect(reloaded.kind).toBe("docx");
    expect(reloaded.parts.size).toBeGreaterThan(0);
  });

  it("pptx: load → dispatchAnalyze → serialize → re-load succeeds", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const result = dispatchAnalyze(pkg);
    expect(result.kind).toBe("pptx");

    const bytes = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(bytes.buffer);
    expect(reloaded.kind).toBe("pptx");
    expect(reloaded.parts.size).toBeGreaterThan(0);
  });

  it("xlsx: roundtrip preserves all part paths", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const bytes = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(bytes.buffer);
    const origPaths = [...pkg.parts.keys()].sort();
    const newPaths = [...reloaded.parts.keys()].sort();
    expect(newPaths).toEqual(origPaths);
  });

  it("docx: roundtrip preserves all part paths", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const bytes = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(bytes.buffer);
    expect([...reloaded.parts.keys()].sort()).toEqual([...pkg.parts.keys()].sort());
  });

  it("pptx: roundtrip preserves all part paths", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    const bytes = serializePackage(pkg);
    const { pkg: reloaded } = await loadPackage(bytes.buffer);
    expect([...reloaded.parts.keys()].sort()).toEqual([...pkg.parts.keys()].sort());
  });
});
