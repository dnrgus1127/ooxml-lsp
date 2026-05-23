import { describe, it, expect } from "vitest";
import { parseTheme } from "../../src/theme/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const FULL_THEME_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr lastClr="000000" val="windowText"/></a:dk1>
      <a:lt1><a:sysClr lastClr="FFFFFF" val="window"/></a:lt1>
      <a:dk2><a:srgbClr val="44546A"/></a:dk2>
      <a:lt2><a:srgbClr val="E7E6E6"/></a:lt2>
      <a:accent1><a:srgbClr val="4472C4"/></a:accent1>
      <a:accent2><a:srgbClr val="ED7D31"/></a:accent2>
      <a:accent3><a:srgbClr val="A9D18E"/></a:accent3>
      <a:accent4><a:srgbClr val="FFC000"/></a:accent4>
      <a:accent5><a:srgbClr val="5A96C8"/></a:accent5>
      <a:accent6><a:srgbClr val="70AD47"/></a:accent6>
      <a:hlink><a:srgbClr val="0563C1"/></a:hlink>
      <a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont><a:latin typeface="Calibri Light"/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/></a:minorFont>
    </a:fontScheme>
  </a:themeElements>
</a:theme>`;

const MINIMAL_THEME_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Minimal">
  <a:themeElements>
    <a:clrScheme name="Min">
      <a:accent1><a:srgbClr val="FF0000"/></a:accent1>
    </a:clrScheme>
    <a:fontScheme name="Min">
      <a:majorFont><a:latin typeface="Arial"/></a:majorFont>
      <a:minorFont><a:latin typeface="Times New Roman"/></a:minorFont>
    </a:fontScheme>
  </a:themeElements>
</a:theme>`;

// ─── clrScheme tests ──────────────────────────────────────────────────────────

describe("parseTheme – clrScheme", () => {
  it("parses all 12 color scheme entries", () => {
    const { clrScheme } = parseTheme(FULL_THEME_XML);
    expect(clrScheme.size).toBe(12);
    expect(clrScheme.get("dk1")).toBe("#000000");
    expect(clrScheme.get("lt1")).toBe("#FFFFFF");
    expect(clrScheme.get("dk2")).toBe("#44546A");
    expect(clrScheme.get("accent1")).toBe("#4472C4");
    expect(clrScheme.get("accent6")).toBe("#70AD47");
    expect(clrScheme.get("hlink")).toBe("#0563C1");
    expect(clrScheme.get("folHlink")).toBe("#954F72");
  });

  it("parses single srgbClr entry in minimal theme", () => {
    const { clrScheme } = parseTheme(MINIMAL_THEME_XML);
    expect(clrScheme.get("accent1")).toBe("#FF0000");
  });
});

// ─── fontScheme tests ─────────────────────────────────────────────────────────

describe("parseTheme – fontScheme", () => {
  it("extracts major and minor typefaces", () => {
    const { fontScheme } = parseTheme(FULL_THEME_XML);
    expect(fontScheme.major).toBe("Calibri Light");
    expect(fontScheme.minor).toBe("Calibri");
  });

  it("extracts different typefaces from minimal theme", () => {
    const { fontScheme } = parseTheme(MINIMAL_THEME_XML);
    expect(fontScheme.major).toBe("Arial");
    expect(fontScheme.minor).toBe("Times New Roman");
  });
});
