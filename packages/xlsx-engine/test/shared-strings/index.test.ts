import { describe, expect, it } from "vitest";
import { parseSharedStrings } from "../../src/shared-strings/index.js";

const SST_NS = `xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"`;

describe("parseSharedStrings", () => {
  it("parses simple <si><t> entries", () => {
    const xml = `<?xml version="1.0"?>
<sst ${SST_NS} count="2" uniqueCount="2">
  <si><t>Hello</t></si>
  <si><t>World</t></si>
</sst>`;
    const { items } = parseSharedStrings(xml);
    expect(items).toHaveLength(2);
    expect(items[0]).toBe("Hello");
    expect(items[1]).toBe("World");
  });

  it("flattens rich-text <si><r><t> runs", () => {
    const xml = `<?xml version="1.0"?>
<sst ${SST_NS} count="1" uniqueCount="1">
  <si>
    <r><rPr/><t>Rich</t></r>
    <r><rPr/><t> Text</t></r>
  </si>
</sst>`;
    const { items } = parseSharedStrings(xml);
    expect(items).toHaveLength(1);
    expect(items[0]).toBe("Rich Text");
  });

  it("returns empty items on malformed XML", () => {
    const { items } = parseSharedStrings("<<not xml>>");
    expect(items).toHaveLength(0);
  });

  it("preserves order matching the sst index", () => {
    const xml = `<?xml version="1.0"?>
<sst ${SST_NS}>
  <si><t>A</t></si>
  <si><t>B</t></si>
  <si><t>C</t></si>
</sst>`;
    const { items } = parseSharedStrings(xml);
    expect(items[0]).toBe("A");
    expect(items[1]).toBe("B");
    expect(items[2]).toBe("C");
  });
});
