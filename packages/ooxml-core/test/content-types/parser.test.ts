import { describe, expect, it } from "vitest";
import { parseContentTypes } from "../../src/content-types/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const VALID_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

const DEFAULTS_ONLY_XML = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
</Types>`;

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("parseContentTypes", () => {
  describe("Default-only XML", () => {
    it("parses Default extensions and returns no diagnostics", () => {
      const { map, diagnostics } = parseContentTypes(DEFAULTS_ONLY_XML);
      expect(diagnostics).toHaveLength(0);
      expect(map.lookup("/word/styles.xml")).toBe("application/xml");
      expect(map.lookup("/_rels/.rels")).toBe(
        "application/vnd.openxmlformats-package.relationships+xml",
      );
    });

    it("lookup returns undefined for unknown extension", () => {
      const { map } = parseContentTypes(DEFAULTS_ONLY_XML);
      expect(map.lookup("/unknown/file.xyz")).toBeUndefined();
    });
  });

  describe("Override precedence", () => {
    it("Override takes precedence over Default for the same path", () => {
      const { map, diagnostics } = parseContentTypes(VALID_XML);
      expect(diagnostics).toHaveLength(0);
      // /word/document.xml has Override — should NOT fall back to "xml" default
      expect(map.lookup("/word/document.xml")).toBe(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml",
      );
    });

    it("lookup falls back to extension Default when no Override matches", () => {
      const { map } = parseContentTypes(VALID_XML);
      // /word/styles.xml has no Override — should use the "xml" Default
      expect(map.lookup("/word/styles.xml")).toBe("application/xml");
    });

    it("lookup returns undefined for path with unknown extension and no Override", () => {
      const { map } = parseContentTypes(VALID_XML);
      expect(map.lookup("/unknown/file.xyz")).toBeUndefined();
    });
  });

  describe("malformed XML", () => {
    it("returns OXML007 diagnostic for malformed XML", () => {
      const { diagnostics } = parseContentTypes("not xml at all");
      expect(diagnostics.length).toBeGreaterThan(0);
      expect(diagnostics[0]?.code).toBe("OXML007");
    });

    it("returns an empty map for malformed XML", () => {
      const { map } = parseContentTypes("not xml at all");
      expect(map.lookup("/anything.xml")).toBeUndefined();
    });
  });
});
