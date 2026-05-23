import { describe, it, expect } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { updatePart } from "../src/update.js";

describe("updatePart", () => {
  it("updates part.data to UTF-8 bytes of the new text", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const newXml = '<root><element val="updated"/></root>';
    const updated = updatePart(pkg, "xl/workbook.xml", newXml);

    const part = updated.parts.get("xl/workbook.xml");
    expect(part).toBeDefined();

    const expected = new TextEncoder().encode(newXml);
    expect(part!.data).toEqual(expected);
  });

  it("does not mutate the original package", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const origData = pkg.parts.get("xl/workbook.xml")!.data.slice();
    updatePart(pkg, "xl/workbook.xml", "<new/>");
    const afterData = pkg.parts.get("xl/workbook.xml")!.data;
    expect(afterData).toEqual(origData);
  });

  it("returns a new package with the same kind and other parts unchanged", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const updated = updatePart(pkg, "xl/workbook.xml", "<new/>");
    expect(updated.kind).toBe(pkg.kind);
    expect(updated.parts.has("[Content_Types].xml")).toBe(true);
    // Other parts unchanged
    const origSheet = pkg.parts.get("xl/worksheets/sheet1.xml");
    const newSheet = updated.parts.get("xl/worksheets/sheet1.xml");
    expect(newSheet?.data).toBe(origSheet?.data);
  });

  it("can add a new part path that didn't exist before", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const updated = updatePart(pkg, "xl/customMetadata.xml", "<meta/>");
    expect(updated.parts.has("xl/customMetadata.xml")).toBe(true);
  });
});
