import { describe, it, expect } from "vitest";
import { parseSlideLayout } from "../../src/slide-layouts/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const TITLE_LAYOUT_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             type="title">
  <p:cSld name="Title Slide">
    <p:spTree>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title 1"/>
          <p:nvPr><p:ph type="ctrTitle"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Subtitle 2"/>
          <p:nvPr><p:ph type="subTitle" idx="1"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sldLayout>`;

const BLANK_LAYOUT_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             type="blank">
  <p:cSld name="Blank"><p:spTree/></p:cSld>
</p:sldLayout>`;

const NO_TYPE_LAYOUT_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld name="Custom"><p:spTree/></p:cSld>
</p:sldLayout>`;

// ─── type attribute tests ─────────────────────────────────────────────────────

describe("parseSlideLayout – type", () => {
  it("extracts layout type from p:sldLayout@type", () => {
    const result = parseSlideLayout(TITLE_LAYOUT_XML);
    expect(result.type).toBe("title");
  });

  it("extracts blank type", () => {
    const result = parseSlideLayout(BLANK_LAYOUT_XML);
    expect(result.type).toBe("blank");
  });

  it("omits type when attribute is absent", () => {
    const result = parseSlideLayout(NO_TYPE_LAYOUT_XML);
    expect(result.type).toBeUndefined();
  });
});

// ─── placeholder tests ────────────────────────────────────────────────────────

describe("parseSlideLayout – placeholders", () => {
  it("parses ctrTitle and subTitle placeholders with source=layout", () => {
    const result = parseSlideLayout(TITLE_LAYOUT_XML);
    expect(result.placeholders).toHaveLength(2);

    expect(result.placeholders[0]?.type).toBe("ctrTitle");
    expect(result.placeholders[0]?.source).toBe("layout");

    expect(result.placeholders[1]?.type).toBe("subTitle");
    expect(result.placeholders[1]?.idx).toBe(1);
    expect(result.placeholders[1]?.source).toBe("layout");
  });

  it("returns empty placeholders for blank layout", () => {
    const result = parseSlideLayout(BLANK_LAYOUT_XML);
    expect(result.placeholders).toHaveLength(0);
  });
});
