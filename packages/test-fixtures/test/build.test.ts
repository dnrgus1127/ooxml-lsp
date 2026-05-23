import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  brokenDocxStyleId,
  brokenPptxLayoutRef,
  brokenXlsxRelId,
  buildMinimalDocx,
  buildMinimalPptx,
  buildMinimalXlsx,
} from "../src/index.js";

function toUint8(buf: ArrayBuffer): Uint8Array {
  return new Uint8Array(buf);
}

function unzip(buf: ArrayBuffer): Record<string, Uint8Array> {
  return unzipSync(toUint8(buf));
}

function hasPkSignature(buf: ArrayBuffer): boolean {
  const bytes = toUint8(buf);
  // PK\x03\x04
  return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

// ─── XLSX ─────────────────────────────────────────────────────────────────────

describe("buildMinimalXlsx", () => {
  it("returns ArrayBuffer with PK signature", () => {
    const buf = buildMinimalXlsx();
    expect(buf).toBeInstanceOf(ArrayBuffer);
    expect(hasPkSignature(buf)).toBe(true);
  });

  it("contains required OOXML parts", () => {
    const files = unzip(buildMinimalXlsx());
    const paths = Object.keys(files);
    expect(paths).toContain("[Content_Types].xml");
    expect(paths).toContain("_rels/.rels");
    expect(paths).toContain("xl/workbook.xml");
    expect(paths).toContain("xl/_rels/workbook.xml.rels");
    expect(paths).toContain("xl/worksheets/sheet1.xml");
    expect(paths).toContain("xl/sharedStrings.xml");
    expect(paths).toContain("xl/styles.xml");
  });
});

// ─── DOCX ─────────────────────────────────────────────────────────────────────

describe("buildMinimalDocx", () => {
  it("returns ArrayBuffer with PK signature", () => {
    const buf = buildMinimalDocx();
    expect(buf).toBeInstanceOf(ArrayBuffer);
    expect(hasPkSignature(buf)).toBe(true);
  });

  it("contains required OOXML parts", () => {
    const files = unzip(buildMinimalDocx());
    const paths = Object.keys(files);
    expect(paths).toContain("[Content_Types].xml");
    expect(paths).toContain("_rels/.rels");
    expect(paths).toContain("word/document.xml");
    expect(paths).toContain("word/_rels/document.xml.rels");
    expect(paths).toContain("word/styles.xml");
    expect(paths).toContain("word/numbering.xml");
    expect(paths).toContain("word/comments.xml");
  });
});

// ─── PPTX ─────────────────────────────────────────────────────────────────────

describe("buildMinimalPptx", () => {
  it("returns ArrayBuffer with PK signature", () => {
    const buf = buildMinimalPptx();
    expect(buf).toBeInstanceOf(ArrayBuffer);
    expect(hasPkSignature(buf)).toBe(true);
  });

  it("contains required OOXML parts", () => {
    const files = unzip(buildMinimalPptx());
    const paths = Object.keys(files);
    expect(paths).toContain("[Content_Types].xml");
    expect(paths).toContain("_rels/.rels");
    expect(paths).toContain("ppt/presentation.xml");
    expect(paths).toContain("ppt/_rels/presentation.xml.rels");
    expect(paths).toContain("ppt/slides/slide1.xml");
    expect(paths).toContain("ppt/slides/_rels/slide1.xml.rels");
    expect(paths).toContain("ppt/slideLayouts/slideLayout1.xml");
    expect(paths).toContain("ppt/slideMasters/slideMaster1.xml");
    expect(paths).toContain("ppt/theme/theme1.xml");
  });
});

// ─── BROKEN variants ─────────────────────────────────────────────────────────

describe("brokenXlsxRelId", () => {
  it("returns valid ZIP (PK signature)", () => {
    const buf = brokenXlsxRelId();
    expect(hasPkSignature(buf)).toBe(true);
  });

  it("workbook sheet rId is not present in workbook.xml.rels", () => {
    const files = unzip(brokenXlsxRelId());
    const decoder = new TextDecoder();
    const workbook = decoder.decode(files["xl/workbook.xml"]);
    const rels = decoder.decode(files["xl/_rels/workbook.xml.rels"]);
    // Extract r:id from workbook sheet element
    const rIdMatch = workbook.match(/r:id="([^"]+)"/);
    expect(rIdMatch).not.toBeNull();
    const rId = rIdMatch![1];
    // That rId must NOT appear in the rels file
    expect(rels).not.toContain(`Id="${rId}"`);
  });
});

describe("brokenDocxStyleId", () => {
  it("returns valid ZIP (PK signature)", () => {
    const buf = brokenDocxStyleId();
    expect(hasPkSignature(buf)).toBe(true);
  });

  it("document references a styleId not defined in styles.xml", () => {
    const files = unzip(brokenDocxStyleId());
    const decoder = new TextDecoder();
    const document = decoder.decode(files["word/document.xml"]);
    const styles = decoder.decode(files["word/styles.xml"]);
    // w:pStyle references a style via w:val; styles.xml defines styles via w:styleId
    const styleValMatch = document.match(/w:pStyle[^/]*w:val="([^"]+)"/);
    expect(styleValMatch).not.toBeNull();
    const styleVal = styleValMatch![1];
    expect(styles).not.toContain(`w:styleId="${styleVal}"`);
  });
});

describe("brokenPptxLayoutRef", () => {
  it("returns valid ZIP (PK signature)", () => {
    const buf = brokenPptxLayoutRef();
    expect(hasPkSignature(buf)).toBe(true);
  });

  it("slide rels references a slideLayout that does not exist in the ZIP", () => {
    const files = unzip(brokenPptxLayoutRef());
    const decoder = new TextDecoder();
    const slideRels = decoder.decode(files["ppt/slides/_rels/slide1.xml.rels"]);
    // Extract slideLayout path from rels
    const layoutMatch = slideRels.match(/Target="([^"]*slideLayout[^"]*)"/);
    expect(layoutMatch).not.toBeNull();
    const layoutTarget = layoutMatch![1]!;
    // Normalize path: rels target is relative to ppt/slides/
    const normalized = layoutTarget.startsWith("../")
      ? "ppt/" + layoutTarget.slice(3)
      : "ppt/slides/" + layoutTarget;
    expect(Object.keys(files)).not.toContain(normalized);
  });
});
