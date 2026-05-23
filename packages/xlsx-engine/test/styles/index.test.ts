import { describe, expect, it } from "vitest";
import { parseStyles } from "../../src/styles/index.js";

const STYLES_NS = `xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"`;

describe("parseStyles – cellXfs", () => {
  it("parses xf entries from cellXfs", () => {
    const xml = `<?xml version="1.0"?>
<styleSheet ${STYLES_NS}>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="14" fontId="1" fillId="2" borderId="0" xfId="0"/>
  </cellXfs>
</styleSheet>`;
    const { xfs } = parseStyles(xml);
    expect(xfs).toHaveLength(2);
    expect(xfs[0]).toEqual({ numFmtId: 0, fontId: 0 });
    expect(xfs[1]).toEqual({ numFmtId: 14, fontId: 1 });
  });
});

describe("parseStyles – numFmts", () => {
  it("parses custom numFmt entries", () => {
    const xml = `<?xml version="1.0"?>
<styleSheet ${STYLES_NS}>
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="dd/mm/yyyy"/>
  </numFmts>
  <cellXfs count="1">
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0"/>
  </cellXfs>
</styleSheet>`;
    const { numFmts, xfs } = parseStyles(xml);
    expect(numFmts[164]).toBe("dd/mm/yyyy");
    expect(xfs[0]?.numFmtId).toBe(164);
  });

  it("returns empty numFmts when no numFmts element", () => {
    const xml = `<?xml version="1.0"?>
<styleSheet ${STYLES_NS}>
  <cellXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
  </cellXfs>
</styleSheet>`;
    const { numFmts } = parseStyles(xml);
    expect(Object.keys(numFmts)).toHaveLength(0);
  });
});
