import { describe, expect, it } from "vitest";
import { parseEndnotes } from "../../src/endnotes/parser.js";

// ─── Fixture XML ─────────────────────────────────────────────────────────────

const ENDNOTES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:endnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:endnote w:type="separator" w:id="-1">
    <w:p><w:r><w:separator/></w:r></w:p>
  </w:endnote>
  <w:endnote w:id="1">
    <w:p><w:r><w:t>First endnote</w:t></w:r></w:p>
  </w:endnote>
  <w:endnote w:id="2">
    <w:p><w:r><w:t>Second </w:t></w:r><w:r><w:t>endnote</w:t></w:r></w:p>
  </w:endnote>
</w:endnotes>`;

// ─── Extraction ───────────────────────────────────────────────────────────────

describe("parseEndnotes – extraction", () => {
  it("extracts all endnotes", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML);
    expect(endnotes).toHaveLength(3);
  });

  it("extracts endnoteId", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML);
    expect(endnotes[1]?.endnoteId).toBe(1);
    expect(endnotes[2]?.endnoteId).toBe(2);
  });

  it("extracts endnoteType for separator", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML);
    expect(endnotes[0]?.endnoteType).toBe("separator");
  });

  it("endnoteType is undefined for normal endnotes", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML);
    expect(endnotes[1]?.endnoteType).toBeUndefined();
  });

  it("extracts text content", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML);
    expect(endnotes[1]?.textContent).toBe("First endnote");
  });

  it("concatenates multiple text runs", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML);
    expect(endnotes[2]?.textContent).toBe("Second endnote");
  });

  it("sets partPath on each endnote", () => {
    const { endnotes } = parseEndnotes(ENDNOTES_XML, "word/endnotes.xml");
    expect(endnotes.every((e) => e.partPath === "word/endnotes.xml")).toBe(true);
  });
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────

describe("parseEndnotes – diagnostics", () => {
  it("returns no diagnostics for valid XML", () => {
    const { diagnostics } = parseEndnotes(ENDNOTES_XML);
    expect(diagnostics).toHaveLength(0);
  });

  it("returns MALFORMED_XML on bad XML", () => {
    const { diagnostics } = parseEndnotes("<unclosed");
    expect(diagnostics[0]?.code).toBe("OXML007");
  });
});
