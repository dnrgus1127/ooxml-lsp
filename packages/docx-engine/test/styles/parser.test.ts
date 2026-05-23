import { describe, expect, it } from "vitest";
import { parseStyles } from "../../src/styles/parser.js";

// ─── Fixture XML ─────────────────────────────────────────────────────────────

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:link w:val="Heading1Char"/>
  </w:style>
  <w:style w:type="character" w:styleId="Strong">
    <w:name w:val="Strong"/>
  </w:style>
  <w:style w:type="character" w:styleId="CommentReference">
    <w:name w:val="annotation reference"/>
  </w:style>
</w:styles>`;

// ─── Parsing ──────────────────────────────────────────────────────────────────

describe("parseStyles – basic extraction", () => {
  it("extracts all styles from the XML", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles).toHaveLength(4);
  });

  it("extracts styleId correctly", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles.map((s) => s.styleId)).toEqual([
      "Normal",
      "Heading1",
      "Strong",
      "CommentReference",
    ]);
  });

  it("extracts type correctly", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[0]?.type).toBe("paragraph");
    expect(styles[2]?.type).toBe("character");
  });

  it("extracts name from w:name child", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[0]?.name).toBe("Normal");
    expect(styles[1]?.name).toBe("heading 1");
  });

  it("marks the default style", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[0]?.isDefault).toBe(true);
    expect(styles[1]?.isDefault).toBe(false);
  });
});

describe("parseStyles – optional chain attributes", () => {
  it("extracts basedOn", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[1]?.basedOn).toBe("Normal");
  });

  it("Normal has no basedOn", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[0]?.basedOn).toBeUndefined();
  });

  it("extracts next", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[1]?.next).toBe("Normal");
  });

  it("extracts link", () => {
    const { styles } = parseStyles(STYLES_XML);
    expect(styles[1]?.link).toBe("Heading1Char");
  });
});

describe("parseStyles – diagnostics", () => {
  it("returns no diagnostics for valid XML", () => {
    const { diagnostics } = parseStyles(STYLES_XML);
    expect(diagnostics).toHaveLength(0);
  });

  it("returns MALFORMED_XML diagnostic on bad XML", () => {
    const { diagnostics } = parseStyles("<unclosed");
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.code).toBe("OXML007");
  });
});

describe("parseStyles – empty styles.xml", () => {
  it("returns empty array for styles root with no children", () => {
    const xml = `<?xml version="1.0"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>`;
    const { styles } = parseStyles(xml);
    expect(styles).toHaveLength(0);
  });
});
