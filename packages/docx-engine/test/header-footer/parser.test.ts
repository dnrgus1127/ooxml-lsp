import { describe, expect, it } from "vitest";
import { parseHeaderFooter } from "../../src/header-footer/parser.js";

// ─── Fixture XML ─────────────────────────────────────────────────────────────

const HEADER_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:r><w:t>Page </w:t></w:r><w:r><w:t>Header</w:t></w:r></w:p>
</w:hdr>`;

const FOOTER_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:r><w:t>Page Footer</w:t></w:r></w:p>
</w:ftr>`;

// ─── Header ───────────────────────────────────────────────────────────────────

describe("parseHeaderFooter – header", () => {
  it("detects kind as header from <w:hdr>", () => {
    const { info } = parseHeaderFooter(HEADER_XML, "word/header1.xml");
    expect(info?.kind).toBe("header");
  });

  it("sets partPath", () => {
    const { info } = parseHeaderFooter(HEADER_XML, "word/header1.xml");
    expect(info?.partPath).toBe("word/header1.xml");
  });

  it("extracts text content from header", () => {
    const { info } = parseHeaderFooter(HEADER_XML, "word/header1.xml");
    expect(info?.textContent).toBe("Page Header");
  });
});

// ─── Footer ───────────────────────────────────────────────────────────────────

describe("parseHeaderFooter – footer", () => {
  it("detects kind as footer from <w:ftr>", () => {
    const { info } = parseHeaderFooter(FOOTER_XML, "word/footer1.xml");
    expect(info?.kind).toBe("footer");
  });

  it("extracts text content from footer", () => {
    const { info } = parseHeaderFooter(FOOTER_XML, "word/footer1.xml");
    expect(info?.textContent).toBe("Page Footer");
  });
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────

describe("parseHeaderFooter – diagnostics", () => {
  it("returns no diagnostics for valid header XML", () => {
    const { diagnostics } = parseHeaderFooter(HEADER_XML, "word/header1.xml");
    expect(diagnostics).toHaveLength(0);
  });

  it("returns MALFORMED_XML on bad XML", () => {
    const { diagnostics } = parseHeaderFooter("<unclosed", "word/header1.xml");
    expect(diagnostics[0]?.code).toBe("OXML007");
  });

  it("info is undefined on bad XML", () => {
    const { info } = parseHeaderFooter("<unclosed", "word/header1.xml");
    expect(info).toBeUndefined();
  });
});
