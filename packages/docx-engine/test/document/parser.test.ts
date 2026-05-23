import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalDocx,
  buildDocxWithStyleAndComment,
} from "@ooxml-tools/test-fixtures";
import { parseDocumentXml } from "../../src/document/parser.js";

// ─── Decode helper ────────────────────────────────────────────────────────────

function decode(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let out = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)),
    );
  }
  return out;
}

// ─── Style usages ─────────────────────────────────────────────────────────────

describe("parseDocumentXml – style usages", () => {
  it("extracts paragraph style usage from w:pStyle", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { styleUsages } = parseDocumentXml(xml);

    const pStyle = styleUsages.find(
      (u) => u.styleId === "Heading1" && u.type === "paragraph",
    );
    expect(pStyle).toBeDefined();
  });

  it("extracts character style usage from w:rStyle", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { styleUsages } = parseDocumentXml(xml);

    const rStyle = styleUsages.find(
      (u) => u.styleId === "Strong" && u.type === "character",
    );
    expect(rStyle).toBeDefined();
  });

  it("partPath is set on style usages", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { styleUsages } = parseDocumentXml(xml, "word/document.xml");

    expect(styleUsages.every((u) => u.partPath === "word/document.xml")).toBe(
      true,
    );
  });

  it("minimal docx has at least the Normal style usage", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { styleUsages } = parseDocumentXml(xml);

    expect(styleUsages.some((u) => u.styleId === "Normal")).toBe(true);
  });
});

// ─── Numbering usages ─────────────────────────────────────────────────────────

describe("parseDocumentXml – numbering usages", () => {
  it("extracts numId and ilvl from w:numPr", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { numberingUsages } = parseDocumentXml(xml);

    expect(numberingUsages).toHaveLength(1);
    expect(numberingUsages[0]?.numId).toBe(1);
    expect(numberingUsages[0]?.ilvl).toBe(0);
  });

  it("minimal docx has no numbering usages", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { numberingUsages } = parseDocumentXml(xml);

    expect(numberingUsages).toHaveLength(0);
  });
});

// ─── Comment references ───────────────────────────────────────────────────────

describe("parseDocumentXml – comment refs", () => {
  it("extracts comment reference from w:commentReference", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { commentRefs } = parseDocumentXml(xml);

    expect(commentRefs).toHaveLength(1);
    expect(commentRefs[0]?.commentId).toBe(1);
  });

  it("minimal docx has no comment refs", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    expect(parseDocumentXml(xml).commentRefs).toHaveLength(0);
  });
});

// ─── Sections ─────────────────────────────────────────────────────────────────

describe("parseDocumentXml – sections", () => {
  it("extracts at least one section from w:sectPr", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { sections } = parseDocumentXml(xml);

    expect(sections.length).toBeGreaterThanOrEqual(1);
  });

  it("section has pageWidth and pageHeight from w:pgSz", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { sections } = parseDocumentXml(xml);

    expect(sections[0]?.pageWidth).toBe(12240);
    expect(sections[0]?.pageHeight).toBe(15840);
  });

  it("section index is 0-based", async () => {
    const { pkg } = await loadPackage(buildDocxWithStyleAndComment());
    const xml = decode(pkg.parts.get("word/document.xml")!.data);

    const { sections } = parseDocumentXml(xml);

    expect(sections[0]?.index).toBe(0);
  });
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────

describe("parseDocumentXml – diagnostics", () => {
  it("returns MALFORMED_XML diagnostic on bad XML", () => {
    const { diagnostics } = parseDocumentXml("<unclosed");

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.code).toBe("OXML007"); // MALFORMED_XML
  });
});
