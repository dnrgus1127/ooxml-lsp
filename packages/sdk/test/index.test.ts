import { describe, expect, it } from "vitest";
import { loadPackage, detectKind } from "../src/index.js";
import {
  buildMinimalXlsx,
  buildMinimalDocx,
  buildMinimalPptx,
} from "@ooxml-tools/test-fixtures";

describe("@ooxml-tools/sdk facade", () => {
  describe("loadPackage", () => {
    it("loads a minimal xlsx and detects kind=xlsx", async () => {
      const buffer = buildMinimalXlsx();
      const { pkg, diagnostics } = await loadPackage(buffer);
      expect(pkg.kind).toBe("xlsx");
      expect(pkg.parts.size).toBeGreaterThan(0);
      expect(diagnostics).toBeDefined();
    });

    it("loads a minimal docx and detects kind=docx", async () => {
      const buffer = buildMinimalDocx();
      const { pkg } = await loadPackage(buffer);
      expect(pkg.kind).toBe("docx");
    });

    it("loads a minimal pptx and detects kind=pptx", async () => {
      const buffer = buildMinimalPptx();
      const { pkg } = await loadPackage(buffer);
      expect(pkg.kind).toBe("pptx");
    });
  });

  describe("detectKind re-export", () => {
    it("is callable (function re-exported from ooxml-core)", () => {
      expect(typeof detectKind).toBe("function");
    });
  });
});
