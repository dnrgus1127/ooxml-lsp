import { strToU8, unzipSync, zipSync } from "fflate";
import { buildMinimalDocx, buildMinimalPptx, buildMinimalXlsx } from "./build.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function enc(xml: string): Uint8Array {
  return strToU8(xml);
}

function rezip(files: Record<string, Uint8Array>): ArrayBuffer {
  const zipped = zipSync(files, { level: 0 });
  const buf = new ArrayBuffer(zipped.byteLength);
  new Uint8Array(buf).set(zipped);
  return buf;
}

function toUint8(buf: ArrayBuffer): Uint8Array {
  return new Uint8Array(buf);
}

function unzip(buf: ArrayBuffer): Record<string, Uint8Array> {
  return unzipSync(toUint8(buf));
}

// ─── brokenXlsxRelId ─────────────────────────────────────────────────────────
// workbook.xml references r:id="rId1" for a sheet, but workbook.xml.rels
// contains no relationship with Id="rId1" (we replace it with a dangling ref).

export function brokenXlsxRelId(): ArrayBuffer {
  const files = unzip(buildMinimalXlsx());

  // Replace the workbook rels so that rId1 is absent — use a different Id
  const brokenWorkbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId99" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["xl/_rels/workbook.xml.rels"] = enc(brokenWorkbookRels);
  return rezip(result);
}

// ─── brokenDocxStyleId ───────────────────────────────────────────────────────
// document.xml references w:styleId="GHOST" but styles.xml has no such style.

export function brokenDocxStyleId(): ArrayBuffer {
  const files = unzip(buildMinimalDocx());

  const brokenDocument = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:p>
      <w:pPr><w:pStyle w:val="GHOST_STYLE_DOES_NOT_EXIST"/></w:pPr>
      <w:r><w:t>Hello</w:t></w:r>
    </w:p>
  </w:body>
</w:document>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["word/document.xml"] = enc(brokenDocument);
  return rezip(result);
}

// ─── brokenPptxLayoutRef ─────────────────────────────────────────────────────
// slide1.xml.rels references a slideLayout path that does not exist in the ZIP.

export function brokenPptxLayoutRef(): ArrayBuffer {
  const files = unzip(buildMinimalPptx());

  // Point to a non-existent layout
  const brokenSlideRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout999.xml"/>
</Relationships>`;

  const result: Record<string, Uint8Array> = { ...files };
  result["ppt/slides/_rels/slide1.xml.rels"] = enc(brokenSlideRels);
  return rezip(result);
}
