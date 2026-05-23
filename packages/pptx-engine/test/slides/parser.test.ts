import { describe, it, expect } from "vitest";
import { parseSlide } from "../../src/slides/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const SLIDE_WITH_TITLE_AND_BODY = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title 1"/>
          <p:nvPr><p:ph type="title"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Content Placeholder 2"/>
          <p:nvPr><p:ph idx="1"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`;

const EMPTY_SLIDE_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld><p:spTree/></p:cSld>
</p:sld>`;

// ─── placeholder tests ────────────────────────────────────────────────────────

describe("parseSlide – placeholders", () => {
  it("parses title and body placeholders", () => {
    const result = parseSlide(SLIDE_WITH_TITLE_AND_BODY);
    expect(result.placeholders).toHaveLength(2);

    const title = result.placeholders[0];
    expect(title?.type).toBe("title");
    expect(title?.idx).toBeUndefined();
    expect(title?.source).toBe("slide");

    const body = result.placeholders[1];
    expect(body?.type).toBeUndefined();
    expect(body?.idx).toBe(1);
    expect(body?.source).toBe("slide");
  });

  it("returns empty placeholders for empty spTree", () => {
    const result = parseSlide(EMPTY_SLIDE_XML);
    expect(result.placeholders).toHaveLength(0);
  });
});

// ─── shapes tests ─────────────────────────────────────────────────────────────

describe("parseSlide – shapes", () => {
  it("extracts shape id and name from cNvPr", () => {
    const result = parseSlide(SLIDE_WITH_TITLE_AND_BODY);
    expect(result.shapes).toHaveLength(2);
    expect(result.shapes[0]?.id).toBe(2);
    expect(result.shapes[0]?.name).toBe("Title 1");
    expect(result.shapes[1]?.id).toBe(3);
  });

  it("returns empty shapes for empty spTree", () => {
    const result = parseSlide(EMPTY_SLIDE_XML);
    expect(result.shapes).toHaveLength(0);
  });
});
