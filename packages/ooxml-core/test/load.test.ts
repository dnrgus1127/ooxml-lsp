import { describe, expect, it } from "vitest";
import {
  brokenXlsxRelId,
  buildMinimalDocx,
  buildMinimalPptx,
  buildMinimalXlsx,
} from "@ooxml-tools/test-fixtures";
import { loadPackage } from "../src/load.js";

// ─── Happy-path loading ───────────────────────────────────────────────────────

describe("loadPackage – valid packages", () => {
  it("loads minimal xlsx: kind='xlsx', parts present", async () => {
    const { pkg, diagnostics } = await loadPackage(buildMinimalXlsx());
    expect(pkg.kind).toBe("xlsx");
    expect(pkg.parts.size).toBeGreaterThan(0);
    expect(pkg.parts.has("xl/workbook.xml")).toBe(true);
    expect(pkg.parts.has("[Content_Types].xml")).toBe(true);
    // Valid packages should produce no error-level diagnostics
    const errors = diagnostics.filter((d) => d.severity === 1 /* error */);
    expect(errors).toHaveLength(0);
  });

  it("loads minimal docx: kind='docx', parts present", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    expect(pkg.kind).toBe("docx");
    expect(pkg.parts.has("word/document.xml")).toBe(true);
    expect(pkg.parts.has("word/styles.xml")).toBe(true);
  });

  it("loads minimal pptx: kind='pptx', parts present", async () => {
    const { pkg } = await loadPackage(buildMinimalPptx());
    expect(pkg.kind).toBe("pptx");
    expect(pkg.parts.has("ppt/presentation.xml")).toBe(true);
    expect(pkg.parts.has("ppt/slides/slide1.xml")).toBe(true);
  });

  it("contentTypes.overrides contains the main document part", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    const mainCt = pkg.contentTypes.overrides["/xl/workbook.xml"];
    expect(mainCt).toContain("spreadsheetml");
  });

  it("relationships graph has package-root rels via getBySource", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    // Root rels come from "_rels/.rels" → sourcePart ""
    const rootRels = pkg.relationships.getBySource("");
    expect(rootRels.length).toBeGreaterThan(0);
    // The root rel should point to the workbook
    const workbookRel = rootRels[0];
    expect(workbookRel?.resolvedTarget).toBeTruthy();
  });

  it("relationships graph resolves workbook part relationships", async () => {
    const { pkg } = await loadPackage(buildMinimalXlsx());
    // xl/_rels/workbook.xml.rels → sourcePart "xl/workbook.xml"
    const workbookRels = pkg.relationships.getBySource("xl/workbook.xml");
    expect(workbookRels.length).toBeGreaterThan(0);
    // Each resolved relationship should have a non-empty resolvedTarget
    for (const rel of workbookRels) {
      expect(rel.resolvedTarget).toBeTruthy();
    }
  });

  it("returns OoxmlPart objects with path + data", async () => {
    const { pkg } = await loadPackage(buildMinimalDocx());
    const part = pkg.parts.get("word/document.xml");
    expect(part).toBeDefined();
    expect(part!.path).toBe("word/document.xml");
    expect(part!.data).toBeInstanceOf(Uint8Array);
    expect(part!.data.length).toBeGreaterThan(0);
  });
});

// ─── Broken variants – must load without throwing ────────────────────────────

describe("loadPackage – broken variants", () => {
  it("loads brokenXlsxRelId without throwing (diagnostics added later)", async () => {
    // NOTE: r:id validation diagnostics are added in a future task.
    // This test just verifies loadPackage itself succeeds.
    await expect(loadPackage(brokenXlsxRelId())).resolves.toBeDefined();
    const { pkg } = await loadPackage(brokenXlsxRelId());
    expect(pkg.kind).toBe("xlsx");
  });
});
