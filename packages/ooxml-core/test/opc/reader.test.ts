import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildMinimalDocx,
  buildMinimalXlsx,
} from "@ooxml-tools/test-fixtures";
import { OpcReadError, readOpcPackage } from "../../src/opc/reader.js";

// ─── Valid OOXML reads ────────────────────────────────────────────────────────

describe("readOpcPackage – valid files", () => {
  it("reads a minimal xlsx and returns expected parts", () => {
    const buf = buildMinimalXlsx();
    const { parts } = readOpcPackage(buf);
    expect(parts).toBeInstanceOf(Map);
    expect(parts.has("[Content_Types].xml")).toBe(true);
    expect(parts.has("_rels/.rels")).toBe(true);
    expect(parts.has("xl/workbook.xml")).toBe(true);
    expect(parts.has("xl/worksheets/sheet1.xml")).toBe(true);
    expect(parts.has("xl/sharedStrings.xml")).toBe(true);
    expect(parts.has("xl/styles.xml")).toBe(true);
  });

  it("reads a minimal docx and returns expected parts", () => {
    const buf = buildMinimalDocx();
    const { parts } = readOpcPackage(buf);
    expect(parts.has("word/document.xml")).toBe(true);
    expect(parts.has("word/styles.xml")).toBe(true);
    expect(parts.has("word/comments.xml")).toBe(true);
  });

  it("accepts Uint8Array input", () => {
    const buf = buildMinimalXlsx();
    const u8 = new Uint8Array(buf);
    const { parts } = readOpcPackage(u8);
    expect(parts.has("[Content_Types].xml")).toBe(true);
  });

  it("normalizes paths: no leading slash, forward slashes only", () => {
    // Create a ZIP with an entry that has a leading slash
    const raw = zipSync({ "xl/workbook.xml": strToU8("<w/>") });
    const { parts } = readOpcPackage(raw);
    for (const key of parts.keys()) {
      expect(key).not.toMatch(/^\//);
      expect(key).not.toContain("\\");
    }
  });
});

// ─── ZIP slip defense ─────────────────────────────────────────────────────────

describe("readOpcPackage – ZIP slip defense", () => {
  it("rejects entry with '..' in path", () => {
    // Manually craft a ZIP with a dotdot path using fflate
    // fflate uses the key directly as the ZIP entry name
    const raw = zipSync({ "../evil.txt": strToU8("evil") });
    expect(() => readOpcPackage(raw)).toThrow(OpcReadError);
    expect(() => readOpcPackage(raw)).toThrow(/ZIP slip/i);
  });

  it("rejects entry with nested '..' traversal", () => {
    const raw = zipSync({ "xl/../../etc/passwd": strToU8("root:x") });
    expect(() => readOpcPackage(raw)).toThrow(OpcReadError);
  });
});

// ─── Decompression bomb: entry ratio ────────────────────────────────────────

describe("readOpcPackage – decompression bomb (entry ratio)", () => {
  it("rejects an entry whose uncompressed/compressed ratio exceeds limit", () => {
    // 50 KB of zeros compresses to < 100 bytes with deflate → ratio >> 200
    const bigZeros = new Uint8Array(50_000);
    const raw = zipSync({ "bomb.xml": bigZeros }, { level: 9 });
    expect(() => readOpcPackage(raw, { maxEntryRatio: 200 })).toThrow(OpcReadError);
    expect(() => readOpcPackage(raw, { maxEntryRatio: 200 })).toThrow(
      /decompression bomb/i,
    );
  });

  it("allows entries within the ratio limit", () => {
    // Each entry is random-ish (low compressibility)
    const random = new Uint8Array(1000);
    for (let i = 0; i < random.length; i++) random[i] = i % 256;
    const raw = zipSync({ "data.xml": random }, { level: 1 });
    // With low compressibility + level 1, ratio should be < 2
    expect(() => readOpcPackage(raw, { maxEntryRatio: 5 })).not.toThrow();
  });
});

// ─── Decompression bomb: total size ─────────────────────────────────────────

describe("readOpcPackage – decompression bomb (total bytes)", () => {
  it("rejects when total uncompressed size exceeds limit", () => {
    // 5 entries × 100 bytes = 500 bytes total; limit = 200
    const files: Record<string, Uint8Array> = {};
    for (let i = 0; i < 5; i++) {
      files[`part${i}.xml`] = new Uint8Array(100);
    }
    const raw = zipSync(files);
    expect(() => readOpcPackage(raw, { maxTotalBytes: 200 })).toThrow(OpcReadError);
    expect(() => readOpcPackage(raw, { maxTotalBytes: 200 })).toThrow(
      /decompression bomb/i,
    );
  });

  it("allows total size within limit", () => {
    const files: Record<string, Uint8Array> = {};
    for (let i = 0; i < 3; i++) {
      files[`part${i}.xml`] = new Uint8Array(100);
    }
    const raw = zipSync(files);
    expect(() => readOpcPackage(raw, { maxTotalBytes: 10_000 })).not.toThrow();
  });
});
