import { describe, it, expect } from "vitest";
import { parsePresentation } from "../../src/presentation/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const TWO_SLIDES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId2"/>
    <p:sldId id="257" r:id="rId3"/>
  </p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;

const NO_SIZE_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:sldIdLst>
    <p:sldId id="256" r:id="rId2"/>
  </p:sldIdLst>
</p:presentation>`;

// ─── slideOrder tests ─────────────────────────────────────────────────────────

describe("parsePresentation – slideOrder", () => {
  it("extracts rId values in order from sldIdLst", () => {
    const result = parsePresentation(TWO_SLIDES_XML);
    expect(result.slideOrder).toEqual(["rId2", "rId3"]);
  });

  it("returns empty slideOrder when no sldIdLst present", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
</p:presentation>`;
    const result = parsePresentation(xml);
    expect(result.slideOrder).toEqual([]);
  });
});

// ─── slideSize tests ──────────────────────────────────────────────────────────

describe("parsePresentation – slideSize", () => {
  it("extracts cx and cy from p:sldSz", () => {
    const result = parsePresentation(TWO_SLIDES_XML);
    expect(result.slideSize).toEqual({ cx: 9144000, cy: 6858000 });
  });

  it("omits slideSize when p:sldSz is absent", () => {
    const result = parsePresentation(NO_SIZE_XML);
    expect(result.slideSize).toBeUndefined();
  });
});
