import { describe, expect, it } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { analyzeWorkbook } from "../../src/analyze.js";
import {
  definitionOfRelId,
  definitionOfStyle,
  definitionOfSharedString,
} from "../../src/definition/index.js";

describe("definitionOfRelId", () => {
  it("resolves workbook sheet rId1 to worksheet partPath", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    const result = definitionOfRelId(graph, "xl/workbook.xml", "rId1");
    expect(result).toBeDefined();
    expect(result?.targetPart).toBe("xl/worksheets/sheet1.xml");
  });

  it("returns undefined for an unknown relId", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(definitionOfRelId(graph, "xl/workbook.xml", "rIdMissing")).toBeUndefined();
  });

  it("returns undefined for an unknown sourcePart", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    expect(definitionOfRelId(graph, "xl/unknown.xml", "rId1")).toBeUndefined();
  });
});

describe("definitionOfStyle", () => {
  it("returns xl/styles.xml as partPath", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    const result = definitionOfStyle(graph, 0);
    expect(result).toBeDefined();
    expect(result?.partPath).toBe("xl/styles.xml");
  });
});

describe("definitionOfSharedString", () => {
  it("returns xl/sharedStrings.xml as partPath", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const { graph } = analyzeWorkbook(pkg);
    const result = definitionOfSharedString(graph, 0);
    expect(result).toBeDefined();
    expect(result?.partPath).toBe("xl/sharedStrings.xml");
  });
});
