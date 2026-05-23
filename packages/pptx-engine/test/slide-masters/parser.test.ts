import { describe, it, expect } from "vitest";
import { parseSlideMaster } from "../../src/slide-masters/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const MASTER_WITH_PLACEHOLDERS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld>
    <p:spTree>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title Placeholder 1"/>
          <p:nvPr><p:ph type="title"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Content Placeholder 2"/>
          <p:nvPr><p:ph type="body" idx="1"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="4" name="Date Placeholder 3"/>
          <p:nvPr><p:ph type="dt" idx="10"/></p:nvPr>
        </p:nvSpPr>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sldMaster>`;

const EMPTY_MASTER_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld><p:spTree/></p:cSld>
</p:sldMaster>`;

// ─── placeholder tests ────────────────────────────────────────────────────────

describe("parseSlideMaster – placeholders", () => {
  it("parses title, body, and date placeholders with source=master", () => {
    const result = parseSlideMaster(MASTER_WITH_PLACEHOLDERS_XML);
    expect(result.placeholders).toHaveLength(3);

    expect(result.placeholders[0]?.type).toBe("title");
    expect(result.placeholders[0]?.source).toBe("master");

    expect(result.placeholders[1]?.type).toBe("body");
    expect(result.placeholders[1]?.idx).toBe(1);
    expect(result.placeholders[1]?.source).toBe("master");

    expect(result.placeholders[2]?.type).toBe("dt");
    expect(result.placeholders[2]?.idx).toBe(10);
  });

  it("returns empty placeholders for empty master", () => {
    const result = parseSlideMaster(EMPTY_MASTER_XML);
    expect(result.placeholders).toHaveLength(0);
  });
});
