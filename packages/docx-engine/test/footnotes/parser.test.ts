import { describe, expect, it } from "vitest";
import { parseFootnotes } from "../../src/footnotes/parser.js";

// ─── Fixture XML ─────────────────────────────────────────────────────────────

const FOOTNOTES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:footnote w:type="separator" w:id="-1">
    <w:p><w:r><w:separator/></w:r></w:p>
  </w:footnote>
  <w:footnote w:type="continuationSeparator" w:id="0">
    <w:p><w:r><w:continuationSeparator/></w:r></w:p>
  </w:footnote>
  <w:footnote w:id="1">
    <w:p><w:r><w:t>First footnote text</w:t></w:r></w:p>
  </w:footnote>
  <w:footnote w:id="2">
    <w:p><w:r><w:t>Second </w:t></w:r><w:r><w:t>footnote</w:t></w:r></w:p>
  </w:footnote>
</w:footnotes>`;

// ─── Extraction ───────────────────────────────────────────────────────────────

describe("parseFootnotes – extraction", () => {
  it("extracts all footnotes", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML);
    expect(footnotes).toHaveLength(4);
  });

  it("extracts footnoteId", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML);
    expect(footnotes[2]?.footnoteId).toBe(1);
    expect(footnotes[3]?.footnoteId).toBe(2);
  });

  it("extracts footnoteType for separator entries", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML);
    expect(footnotes[0]?.footnoteType).toBe("separator");
    expect(footnotes[1]?.footnoteType).toBe("continuationSeparator");
  });

  it("footnoteType is undefined for normal footnotes", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML);
    expect(footnotes[2]?.footnoteType).toBeUndefined();
  });

  it("extracts text content from normal footnote", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML);
    expect(footnotes[2]?.textContent).toBe("First footnote text");
  });

  it("concatenates multiple text runs", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML);
    expect(footnotes[3]?.textContent).toBe("Second footnote");
  });

  it("sets partPath on each footnote", () => {
    const { footnotes } = parseFootnotes(FOOTNOTES_XML, "word/footnotes.xml");
    expect(footnotes.every((f) => f.partPath === "word/footnotes.xml")).toBe(
      true,
    );
  });
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────

describe("parseFootnotes – diagnostics", () => {
  it("returns no diagnostics for valid XML", () => {
    const { diagnostics } = parseFootnotes(FOOTNOTES_XML);
    expect(diagnostics).toHaveLength(0);
  });

  it("returns MALFORMED_XML on bad XML", () => {
    const { diagnostics } = parseFootnotes("<unclosed");
    expect(diagnostics[0]?.code).toBe("OXML007");
  });
});
