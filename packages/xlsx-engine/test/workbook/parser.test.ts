import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import {
  buildMinimalXlsx,
  buildXlsxWithDefinedName,
} from "@ooxml-tools/test-fixtures";
import { parseWorkbook } from "../../src/workbook/parser.js";

// ─── Decode helper ────────────────────────────────────────────────────────────

function decode(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let out = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)),
    );
  }
  return out;
}

// ─── Sheet list parsing ───────────────────────────────────────────────────────

describe("parseWorkbook – sheet list", () => {
  it("parses Sheet1 from minimal xlsx", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const xml = decode(pkg.parts.get("xl/workbook.xml")!.data);
    const rels = pkg.relationships.getBySource("xl/workbook.xml");

    const { sheets, diagnostics } = parseWorkbook(xml, rels);

    expect(sheets).toHaveLength(1);
    expect(sheets[0]?.name).toBe("Sheet1");
    expect(sheets[0]?.sheetId).toBe("1");
    expect(sheets[0]?.rId).toBe("rId1");
    expect(sheets[0]?.partPath).toBe("xl/worksheets/sheet1.xml");
    expect(diagnostics).toHaveLength(0);
  });
});

// ─── definedName parsing ──────────────────────────────────────────────────────

describe("parseWorkbook – definedNames", () => {
  it("parses MyRange from fixture with definedNames", async () => {
    const { pkg } = await loadPackage(buildXlsxWithDefinedName());
    const xml = decode(pkg.parts.get("xl/workbook.xml")!.data);
    const rels = pkg.relationships.getBySource("xl/workbook.xml");

    const { definedNames, diagnostics } = parseWorkbook(xml, rels);

    expect(definedNames).toHaveLength(1);
    expect(definedNames[0]?.name).toBe("MyRange");
    expect(definedNames[0]?.refersTo).toBe("Sheet1!$A$1");
    expect(diagnostics).toHaveLength(0);
  });

  it("returns empty definedNames when none present", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const xml = decode(pkg.parts.get("xl/workbook.xml")!.data);
    const rels = pkg.relationships.getBySource("xl/workbook.xml");

    const { definedNames } = parseWorkbook(xml, rels);
    expect(definedNames).toHaveLength(0);
  });
});

// ─── Dangling r:id diagnostic ─────────────────────────────────────────────────

describe("parseWorkbook – dangling r:id", () => {
  it("emits OXML005 when sheet r:id has no matching relationship", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
          xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Sheet1" sheetId="1" r:id="rIdMissing"/>
  </sheets>
</workbook>`;

    const { sheets, diagnostics } = parseWorkbook(xml, []);

    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.code).toBe("OXML005");
    expect(sheets[0]?.partPath).toBeUndefined();
  });
});
