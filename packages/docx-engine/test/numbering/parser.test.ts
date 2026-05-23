import { describe, expect, it } from "vitest";
import { parseNumbering } from "../../src/numbering/parser.js";

// ─── Fixture XML ─────────────────────────────────────────────────────────────

const NUMBERING_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0">
    <w:lvl w:ilvl="0">
      <w:start w:val="1"/>
      <w:numFmt w:val="decimal"/>
      <w:lvlText w:val="%1."/>
    </w:lvl>
    <w:lvl w:ilvl="1">
      <w:start w:val="1"/>
      <w:numFmt w:val="lowerLetter"/>
      <w:lvlText w:val="%2)"/>
    </w:lvl>
  </w:abstractNum>
  <w:abstractNum w:abstractNumId="1">
    <w:lvl w:ilvl="0">
      <w:start w:val="1"/>
      <w:numFmt w:val="bullet"/>
      <w:lvlText w:val="&#x2022;"/>
    </w:lvl>
  </w:abstractNum>
  <w:num w:numId="1">
    <w:abstractNumId w:val="0"/>
  </w:num>
  <w:num w:numId="2">
    <w:abstractNumId w:val="1"/>
    <w:lvlOverride w:ilvl="0">
      <w:startOverride w:val="5"/>
    </w:lvlOverride>
  </w:num>
</w:numbering>`;

// ─── abstractNums ─────────────────────────────────────────────────────────────

describe("parseNumbering – abstractNums", () => {
  it("extracts all abstractNums", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums).toHaveLength(2);
  });

  it("extracts abstractNumId", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums[0]?.abstractNumId).toBe(0);
    expect(abstractNums[1]?.abstractNumId).toBe(1);
  });

  it("extracts levels from abstractNum", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums[0]?.levels).toHaveLength(2);
    expect(abstractNums[1]?.levels).toHaveLength(1);
  });

  it("extracts level ilvl", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums[0]?.levels[0]?.ilvl).toBe(0);
    expect(abstractNums[0]?.levels[1]?.ilvl).toBe(1);
  });

  it("extracts level numFmt", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums[0]?.levels[0]?.numFmt).toBe("decimal");
    expect(abstractNums[0]?.levels[1]?.numFmt).toBe("lowerLetter");
  });

  it("extracts level lvlText", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums[0]?.levels[0]?.lvlText).toBe("%1.");
  });

  it("extracts level start", () => {
    const { abstractNums } = parseNumbering(NUMBERING_XML);
    expect(abstractNums[0]?.levels[0]?.start).toBe(1);
  });
});

// ─── numInstances ─────────────────────────────────────────────────────────────

describe("parseNumbering – numInstances", () => {
  it("extracts all num instances", () => {
    const { numInstances } = parseNumbering(NUMBERING_XML);
    expect(numInstances).toHaveLength(2);
  });

  it("extracts numId", () => {
    const { numInstances } = parseNumbering(NUMBERING_XML);
    expect(numInstances[0]?.numId).toBe(1);
    expect(numInstances[1]?.numId).toBe(2);
  });

  it("extracts abstractNumId reference", () => {
    const { numInstances } = parseNumbering(NUMBERING_XML);
    expect(numInstances[0]?.abstractNumId).toBe(0);
    expect(numInstances[1]?.abstractNumId).toBe(1);
  });

  it("num with no overrides has empty levelOverrides array", () => {
    const { numInstances } = parseNumbering(NUMBERING_XML);
    expect(numInstances[0]?.levelOverrides).toHaveLength(0);
  });

  it("extracts lvlOverride with startOverride", () => {
    const { numInstances } = parseNumbering(NUMBERING_XML);
    const overrides = numInstances[1]?.levelOverrides ?? [];
    expect(overrides).toHaveLength(1);
    expect(overrides[0]?.ilvl).toBe(0);
    expect(overrides[0]?.startOverride).toBe(5);
  });
});

// ─── diagnostics ─────────────────────────────────────────────────────────────

describe("parseNumbering – diagnostics", () => {
  it("returns no diagnostics for valid XML", () => {
    const { diagnostics } = parseNumbering(NUMBERING_XML);
    expect(diagnostics).toHaveLength(0);
  });

  it("returns MALFORMED_XML diagnostic on bad XML", () => {
    const { diagnostics } = parseNumbering("<unclosed");
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.code).toBe("OXML007");
  });
});
