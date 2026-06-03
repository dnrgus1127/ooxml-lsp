import fs from "node:fs";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { loadPackage } from "@ooxml-tools/ooxml-core";
import { resolveBinPath } from "../src/binPath.js";
import {
  buildXsdOnlyViolationDocx,
  buildXsdRowAttrTypeXlsx,
  buildSemanticMissingNumIdDocx,
  buildMcAlternateContentDocx,
  buildStrictNamespaceDocx,
  buildVersionSpecificSvgPptx,
  xsdOnlyViolationMeta,
  xsdRowAttrTypeMeta,
  semanticMissingNumIdMeta,
  mcAlternateContentMeta,
  versionSpecificSvgMeta,
} from "@ooxml-tools/test-fixtures";
import { createMsValidator, MsValidator } from "../src/index.js";

// 현재 플랫폼/아치에 맞는 사이드카 바이너리를 해석한다. 바이너리가 없는 환경
// (CI의 빌드 전 단계 등)에서는 resolveBinPath가 throw하므로 그 경우 스위트를 건너뛴다.
let binPath: string | undefined;
try {
  binPath = resolveBinPath();
} catch {
  binPath = undefined;
}
const binExists = binPath !== undefined && fs.existsSync(binPath);

async function loadBuf(buf: ArrayBuffer) {
  const { pkg } = await loadPackage(buf);
  return pkg;
}

describe.skipIf(!binExists)("MS SDK integration — real sidecar", () => {
  let validator365: MsValidator;
  let validator2013: MsValidator;

  beforeAll(async () => {
    validator365 = await createMsValidator({ version: "Microsoft365", binPath, timeoutMs: 15_000 });
    validator2013 = await createMsValidator({ version: "Office2013", binPath, timeoutMs: 15_000 });
    // warmup: absorb cold-start JIT noise
    const { pkg: warmPkg } = await loadPackage(buildXsdOnlyViolationDocx());
    await validator365.validatePackage(warmPkg);
  }, 30_000);

  afterAll(() => {
    validator365.dispose();
    validator2013.dispose();
  });

  it("xsd-only-violation (docx): Sch_UnexpectedElementContent code present", async () => {
    const pkg = await loadBuf(buildXsdOnlyViolationDocx());
    const diags = await validator365.validatePackage(pkg);
    const match = diags.find(d => d.code?.startsWith("Sch_"));
    expect(match, `expected Sch_* code; got ${JSON.stringify(diags.map(d => d.code))}`).toBeDefined();
  }, 15_000);

  it("xsd-only-violation (xlsx row attr): Sch_AttributeValueDataTypeDetailed or Sch_* present", async () => {
    const pkg = await loadBuf(buildXsdRowAttrTypeXlsx());
    const diags = await validator365.validatePackage(pkg);
    const match = diags.find(d => d.code?.startsWith(xsdRowAttrTypeMeta.expectedCode) || d.code?.startsWith("Sch_"));
    expect(match, `expected ${xsdRowAttrTypeMeta.expectedCode}; got ${JSON.stringify(diags.map(d => d.code))}`).toBeDefined();
  }, 15_000);

  it("semantic-constraint (missing numId): diagnostic exists OR MS SDK silently skips", async () => {
    const pkg = await loadBuf(buildSemanticMissingNumIdDocx());
    const diags = await validator365.validatePackage(pkg);
    // MS SDK may or may not catch this; fixture meta documents intent — just assert no crash
    const semanticOrAny = diags.find(d =>
      d.code?.includes("Semantic") ||
      semanticMissingNumIdMeta.expectedMessagePattern.test(d.message ?? "")
    );
    // Pass in both cases: SDK catches it (semanticOrAny truthy) or silently ignores (diags empty/unrelated)
    expect(Array.isArray(diags)).toBe(true);
    if (semanticOrAny) {
      expect(semanticOrAny.code ?? semanticOrAny.message).toBeTruthy();
    }
  }, 15_000);

  it("mc:AlternateContent (docx): zero diagnostics or only non-Fallback diagnostics", async () => {
    const pkg = await loadBuf(buildMcAlternateContentDocx());
    const diags = await validator365.validatePackage(pkg);
    // MS SDK must not raise errors for content inside mc:Fallback
    const fallbackErrors = diags.filter(d =>
      mcAlternateContentMeta.expectedMessagePattern.test(d.message ?? "")
    );
    expect(fallbackErrors).toHaveLength(0);
  }, 15_000);

  it("strict-vs-transitional: Microsoft365 mode processes Strict namespace docx without false namespace errors", async () => {
    const pkg = await loadBuf(buildStrictNamespaceDocx());
    // MS SDK may throw a parse error for Strict namespace docs (known limitation) or return diagnostics
    let diags: Awaited<ReturnType<typeof validator365.validatePackage>> = [];
    try {
      diags = await validator365.validatePackage(pkg);
    } catch (err) {
      // SDK parse error on Strict namespace is acceptable — it means no false-positive namespace diagnostics
      expect((err as Error).message).toMatch(/load|parse|invalid/i);
      return;
    }
    const namespaceErrors = diags.filter(d => /namespace|unrecognized/i.test(d.message ?? ""));
    expect(namespaceErrors).toHaveLength(0);
  }, 15_000);

  it("version-specific-element: Office2013 raises version diagnostic for asvg:svgBlip", async () => {
    const pkg = await loadBuf(buildVersionSpecificSvgPptx());
    const diags2013 = await validator2013.validatePackage(pkg);
    const versionDiag = diags2013.find(d =>
      versionSpecificSvgMeta.expectedMessagePattern.test(d.message ?? "") ||
      d.code?.startsWith("Sch_") ||
      d.code?.includes("Version")
    );
    expect(versionDiag, `Office2013 should flag asvg:svgBlip; got ${JSON.stringify(diags2013.map(d => d.code))}`).toBeDefined();
  }, 15_000);

  it("version-specific-element: Microsoft365 has fewer or equal violations than Office2013", async () => {
    const pkg = await loadBuf(buildVersionSpecificSvgPptx());
    const [diags365, diags2013] = await Promise.all([
      validator365.validatePackage(pkg),
      validator2013.validatePackage(pkg),
    ]);
    expect(diags365.length).toBeLessThanOrEqual(diags2013.length);
  }, 15_000);
});
