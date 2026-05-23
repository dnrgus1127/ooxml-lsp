import { describe, expect, it } from "vitest";
import {
  buildMinimalDocx,
  buildMinimalPptx,
  buildMinimalXlsx,
} from "@ooxml-tools/test-fixtures";
import { ContentTypeMap } from "../src/content-types/map.js";
import { readOpcPackage } from "../src/opc/reader.js";
import { detectKind } from "../src/detect.js";

// ─── Path-heuristic detection (no ContentTypeMap) ────────────────────────────

describe("detectKind – path heuristics", () => {
  it("detects xlsx from minimal xlsx parts", () => {
    const { parts } = readOpcPackage(buildMinimalXlsx());
    expect(detectKind(parts)).toBe("xlsx");
  });

  it("detects docx from minimal docx parts", () => {
    const { parts } = readOpcPackage(buildMinimalDocx());
    expect(detectKind(parts)).toBe("docx");
  });

  it("detects pptx from minimal pptx parts", () => {
    const { parts } = readOpcPackage(buildMinimalPptx());
    expect(detectKind(parts)).toBe("pptx");
  });

  it("returns undefined for an empty package", () => {
    expect(detectKind(new Map())).toBeUndefined();
  });

  it("returns undefined when no known root part is present", () => {
    const parts = new Map([["word/styles.xml", new Uint8Array(4)]]);
    expect(detectKind(parts)).toBeUndefined();
  });
});

// ─── ContentTypeMap-priority detection ───────────────────────────────────────

describe("detectKind – ContentTypeMap priority", () => {
  it("uses ContentTypeMap to detect xlsx", () => {
    const map = new ContentTypeMap();
    map.addOverride(
      "/xl/workbook.xml",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml",
    );
    expect(detectKind(new Map(), map)).toBe("xlsx");
  });

  it("uses ContentTypeMap to detect docx", () => {
    const map = new ContentTypeMap();
    map.addOverride(
      "/word/document.xml",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml",
    );
    expect(detectKind(new Map(), map)).toBe("docx");
  });

  it("uses ContentTypeMap to detect pptx", () => {
    const map = new ContentTypeMap();
    map.addOverride(
      "/ppt/presentation.xml",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml",
    );
    expect(detectKind(new Map(), map)).toBe("pptx");
  });

  it("ContentTypeMap overrides path heuristics when they would disagree", () => {
    // Parts look like xlsx but ContentTypeMap says docx
    const parts = new Map([["xl/workbook.xml", new Uint8Array(4)]]);
    const map = new ContentTypeMap();
    map.addOverride(
      "/word/document.xml",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml",
    );
    expect(detectKind(parts, map)).toBe("docx");
  });

  it("falls back to path heuristics when ContentTypeMap has no matching entry", () => {
    const parts = new Map([["ppt/presentation.xml", new Uint8Array(4)]]);
    const emptyMap = new ContentTypeMap();
    expect(detectKind(parts, emptyMap)).toBe("pptx");
  });

  it("detects xlsx from actual parsed ContentTypeMap (test-fixtures)", () => {
    const { parts } = readOpcPackage(buildMinimalXlsx());
    const map = new ContentTypeMap();
    // Mimic what parseContentTypes would produce for xlsx
    map.addOverride(
      "/xl/workbook.xml",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml",
    );
    expect(detectKind(parts, map)).toBe("xlsx");
  });
});
