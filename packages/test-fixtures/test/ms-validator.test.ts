import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildMcAlternateContentDocx,
  buildSemanticMissingNumIdDocx,
  buildStrictNamespaceDocx,
  buildVersionSpecificSvgPptx,
  buildXsdOnlyViolationDocx,
  buildXsdRowAttrTypeXlsx,
  mcAlternateContentMeta,
  semanticMissingNumIdMeta,
  strictTransitionalMeta,
  versionSpecificSvgMeta,
  xsdOnlyViolationMeta,
  xsdRowAttrTypeMeta,
} from "../src/index.js";
import type { FixtureMeta } from "../src/index.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toUint8(buf: ArrayBuffer): Uint8Array {
  return new Uint8Array(buf);
}

function unzip(buf: ArrayBuffer): Record<string, Uint8Array> {
  return unzipSync(toUint8(buf));
}

function hasPkSignature(buf: ArrayBuffer): boolean {
  const b = toUint8(buf);
  return b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
}

function decode(files: Record<string, Uint8Array>, path: string): string {
  const raw = files[path];
  if (raw === undefined) throw new Error(`Part not found: ${path}`);
  return new TextDecoder().decode(raw);
}

function assertOoxmlStructure(
  buf: ArrayBuffer,
  requiredParts: readonly string[],
): Record<string, Uint8Array> {
  expect(hasPkSignature(buf)).toBe(true);
  const files = unzip(buf);
  expect(Object.keys(files)).toContain("[Content_Types].xml");
  expect(Object.keys(files)).toContain("_rels/.rels");
  for (const part of requiredParts) {
    expect(Object.keys(files)).toContain(part);
  }
  return files;
}

function assertMetaShape(meta: FixtureMeta): void {
  expect(meta.category).toBeTruthy();
  expect(meta.expectedCode).toBeTruthy();
  expect(meta.affectedPartUri.startsWith("/")).toBe(true);
  expect(meta.expectedMessagePattern).toBeInstanceOf(RegExp);
}

// ─── 1. XSD-only violation — illegal child in w:p ────────────────────────────

describe("buildXsdOnlyViolationDocx", () => {
  it("returns a valid ZIP with required docx parts", () => {
    assertOoxmlStructure(buildXsdOnlyViolationDocx(), [
      "word/document.xml",
      "word/_rels/document.xml.rels",
      "word/styles.xml",
    ]);
  });

  it("document.xml contains the illegal w:ILLEGAL_CHILD element", () => {
    const files = unzip(buildXsdOnlyViolationDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).toContain("w:ILLEGAL_CHILD");
  });

  it("meta category is xsd-only-violation", () => {
    expect(xsdOnlyViolationMeta.category).toBe("xsd-only-violation");
  });

  it("meta affectedPartUri points to document.xml", () => {
    expect(xsdOnlyViolationMeta.affectedPartUri).toBe("/word/document.xml");
  });

  it("meta has valid shape", () => {
    assertMetaShape(xsdOnlyViolationMeta);
  });
});

// ─── 1b. XSD-only violation — row r attribute type mismatch ──────────────────

describe("buildXsdRowAttrTypeXlsx", () => {
  it("returns a valid ZIP with required xlsx parts", () => {
    assertOoxmlStructure(buildXsdRowAttrTypeXlsx(), [
      "xl/workbook.xml",
      "xl/worksheets/sheet1.xml",
    ]);
  });

  it("sheet1.xml contains row with non-numeric r attribute", () => {
    const files = unzip(buildXsdRowAttrTypeXlsx());
    const sheet = decode(files, "xl/worksheets/sheet1.xml");
    expect(sheet).toMatch(/r="not-a-number"/);
  });

  it("meta category is xsd-only-violation", () => {
    expect(xsdRowAttrTypeMeta.category).toBe("xsd-only-violation");
  });

  it("meta affectedPartUri points to sheet1.xml", () => {
    expect(xsdRowAttrTypeMeta.affectedPartUri).toBe(
      "/xl/worksheets/sheet1.xml",
    );
  });

  it("meta has valid shape", () => {
    assertMetaShape(xsdRowAttrTypeMeta);
  });
});

// ─── 2. Semantic constraint — missing numId in numbering.xml ─────────────────

describe("buildSemanticMissingNumIdDocx", () => {
  it("returns a valid ZIP with required docx parts", () => {
    assertOoxmlStructure(buildSemanticMissingNumIdDocx(), [
      "word/document.xml",
      "word/numbering.xml",
    ]);
  });

  it("document.xml references numId 3", () => {
    const files = unzip(buildSemanticMissingNumIdDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).toContain('w:val="3"');
  });

  it("numbering.xml does not define w:numId 3", () => {
    const files = unzip(buildSemanticMissingNumIdDocx());
    const numbering = decode(files, "word/numbering.xml");
    // numId="3" must be absent as a w:num definition
    expect(numbering).not.toMatch(/w:num\s[^>]*w:numId="3"/);
  });

  it("meta category is semantic-constraint", () => {
    expect(semanticMissingNumIdMeta.category).toBe("semantic-constraint");
  });

  it("meta has valid shape", () => {
    assertMetaShape(semanticMissingNumIdMeta);
  });
});

// ─── 3. mc:AlternateContent — unknown element in Fallback ────────────────────

describe("buildMcAlternateContentDocx", () => {
  it("returns a valid ZIP with required docx parts", () => {
    assertOoxmlStructure(buildMcAlternateContentDocx(), [
      "word/document.xml",
    ]);
  });

  it("document.xml contains mc:AlternateContent with mc:Fallback", () => {
    const files = unzip(buildMcAlternateContentDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).toContain("mc:AlternateContent");
    expect(doc).toContain("mc:Fallback");
  });

  it("Fallback contains the unknown future element that a naive validator would reject", () => {
    const files = unzip(buildMcAlternateContentDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).toContain("w14:unknownFutureElement");
  });

  it("document declares mc:Ignorable to mark w14 namespace as ignorable", () => {
    const files = unzip(buildMcAlternateContentDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).toContain('mc:Ignorable="w14"');
  });

  it("meta category is mc-alternate-content", () => {
    expect(mcAlternateContentMeta.category).toBe("mc-alternate-content");
  });

  it("meta has valid shape", () => {
    assertMetaShape(mcAlternateContentMeta);
  });
});

// ─── 4. Strict vs Transitional namespace dispatch ────────────────────────────

describe("buildStrictNamespaceDocx", () => {
  it("returns a valid ZIP with required docx parts", () => {
    assertOoxmlStructure(buildStrictNamespaceDocx(), [
      "word/document.xml",
      "word/styles.xml",
    ]);
  });

  it("document.xml uses ISO 29500 Strict namespace (purl.oclc.org)", () => {
    const files = unzip(buildStrictNamespaceDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).toContain("http://purl.oclc.org/ooxml/wordprocessingml/main");
  });

  it("document.xml does not use the Transitional namespace", () => {
    const files = unzip(buildStrictNamespaceDocx());
    const doc = decode(files, "word/document.xml");
    expect(doc).not.toContain(
      "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    );
  });

  it("styles.xml also uses the Strict namespace", () => {
    const files = unzip(buildStrictNamespaceDocx());
    const styles = decode(files, "word/styles.xml");
    expect(styles).toContain("http://purl.oclc.org/ooxml/wordprocessingml/main");
  });

  it("meta category is strict-vs-transitional", () => {
    expect(strictTransitionalMeta.category).toBe("strict-vs-transitional");
  });

  it("meta has valid shape", () => {
    assertMetaShape(strictTransitionalMeta);
  });
});

// ─── 5. Version-specific element — DrawingML SVG (Office 2016+) ──────────────

describe("buildVersionSpecificSvgPptx", () => {
  it("returns a valid ZIP with required pptx parts", () => {
    assertOoxmlStructure(buildVersionSpecificSvgPptx(), [
      "ppt/presentation.xml",
      "ppt/slides/slide1.xml",
      "ppt/slides/_rels/slide1.xml.rels",
      "ppt/slideLayouts/slideLayout1.xml",
      "ppt/slideMasters/slideMaster1.xml",
      "ppt/theme/theme1.xml",
    ]);
  });

  it("slide1.xml contains asvg:svgBlip (Office 2016+ SVG element)", () => {
    const files = unzip(buildVersionSpecificSvgPptx());
    const slide = decode(files, "ppt/slides/slide1.xml");
    expect(slide).toContain("asvg:svgBlip");
  });

  it("slide1.xml declares the asvg namespace", () => {
    const files = unzip(buildVersionSpecificSvgPptx());
    const slide = decode(files, "ppt/slides/slide1.xml");
    expect(slide).toContain(
      "http://schemas.microsoft.com/office/drawing/2016/SVG/main",
    );
  });

  it("slide1.xml wraps asvg element in a:ext with the correct SVG URI", () => {
    const files = unzip(buildVersionSpecificSvgPptx());
    const slide = decode(files, "ppt/slides/slide1.xml");
    // ECMA-376 extension list URI for SVG
    expect(slide).toContain("{96DAC541-7B7A-43D3-8B79-37D633B846F1}");
  });

  it("meta category is version-specific-element", () => {
    expect(versionSpecificSvgMeta.category).toBe("version-specific-element");
  });

  it("meta affectedPartUri points to slide1.xml", () => {
    expect(versionSpecificSvgMeta.affectedPartUri).toBe(
      "/ppt/slides/slide1.xml",
    );
  });

  it("meta has valid shape", () => {
    assertMetaShape(versionSpecificSvgMeta);
  });
});
