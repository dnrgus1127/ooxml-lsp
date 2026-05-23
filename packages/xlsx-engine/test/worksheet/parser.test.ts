import { describe, expect, it } from "vitest";
import { parseWorksheet } from "../../src/worksheet/parser.js";

const SHEET_NS = `xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"`;

describe("parseWorksheet – cells", () => {
  it("extracts a shared-string cell", () => {
    const xml = `<?xml version="1.0"?>
<worksheet ${SHEET_NS}>
  <sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c></row>
  </sheetData>
</worksheet>`;
    const { cells, diagnostics } = parseWorksheet(xml);
    expect(diagnostics).toHaveLength(0);
    expect(cells.size).toBe(1);
    const cell = cells.get("A1")!;
    expect(cell.ref).toBe("A1");
    expect(cell.type).toBe("s");
    expect(cell.value).toBe("0");
    expect(cell.formula).toBeUndefined();
  });

  it("extracts a numeric cell (default type)", () => {
    const xml = `<?xml version="1.0"?>
<worksheet ${SHEET_NS}>
  <sheetData>
    <row r="2"><c r="B2"><v>42</v></c></row>
  </sheetData>
</worksheet>`;
    const { cells } = parseWorksheet(xml);
    const cell = cells.get("B2")!;
    expect(cell.type).toBe("n");
    expect(cell.value).toBe("42");
  });

  it("extracts a formula cell", () => {
    const xml = `<?xml version="1.0"?>
<worksheet ${SHEET_NS}>
  <sheetData>
    <row r="1"><c r="C1"><f>SUM(A1:B1)</f><v>5</v></c></row>
  </sheetData>
</worksheet>`;
    const { cells } = parseWorksheet(xml);
    const cell = cells.get("C1")!;
    expect(cell.formula).toBe("SUM(A1:B1)");
    expect(cell.value).toBe("5");
  });

  it("extracts styleIndex from s attribute", () => {
    const xml = `<?xml version="1.0"?>
<worksheet ${SHEET_NS}>
  <sheetData>
    <row r="1"><c r="D1" s="3"><v>1</v></c></row>
  </sheetData>
</worksheet>`;
    const { cells } = parseWorksheet(xml);
    expect(cells.get("D1")?.styleIndex).toBe(3);
  });
});

describe("parseWorksheet – dimension", () => {
  it("extracts dimension ref when present", () => {
    const xml = `<?xml version="1.0"?>
<worksheet ${SHEET_NS}>
  <dimension ref="A1:C3"/>
  <sheetData/>
</worksheet>`;
    const { dimension } = parseWorksheet(xml);
    expect(dimension).toBe("A1:C3");
  });

  it("dimension is undefined when absent", () => {
    const xml = `<?xml version="1.0"?>
<worksheet ${SHEET_NS}><sheetData/></worksheet>`;
    const { dimension } = parseWorksheet(xml);
    expect(dimension).toBeUndefined();
  });
});
