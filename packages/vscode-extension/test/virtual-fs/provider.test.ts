import { describe, it, expect, beforeEach } from "vitest";
import { OoxmlContentProvider } from "../../src/virtual-fs/provider.js";
import { OoxmlExtensionState } from "../../src/state.js";

// ─── Mock URI helper ──────────────────────────────────────────────────────────

function mockUri(uri: string): { toString(): string } {
  return { toString: () => uri };
}

// ─── Tests ────────────────────────────────────────────────────────────────────
// NOTE: packageId must NOT contain slashes — the virtual URI authority component
// is delimited by the first "/" after "ooxml-<kind>://". Use opaque IDs.

describe("OoxmlContentProvider", () => {
  let state: OoxmlExtensionState;
  let provider: OoxmlContentProvider;

  beforeEach(() => {
    state = new OoxmlExtensionState();
    provider = new OoxmlContentProvider(state);
  });

  it("returns empty string for unknown packageId", () => {
    const uri = mockUri("ooxml-xlsx://unknown-pkg/xl/workbook.xml");
    expect(provider.provideTextDocumentContent(uri)).toBe("");
  });

  it("returns empty string for invalid URI scheme", () => {
    const uri = mockUri("file:///not/an/ooxml/uri");
    expect(provider.provideTextDocumentContent(uri)).toBe("");
  });

  it("returns the correct part text for a known xlsx package", () => {
    const packageId = "pkg-xlsx-001";
    const partPath = "xl/workbook.xml";
    const partText = '<workbook xmlns="http://schemas.openxmlformats.org/"/>';

    state.set(packageId, {
      kind: "xlsx",
      parts: new Map([[partPath, partText]]),
      originalUri: "file:///Users/foo/test.xlsx",
    });

    const uri = mockUri(`ooxml-xlsx://${packageId}/${partPath}`);
    expect(provider.provideTextDocumentContent(uri)).toBe(partText);
  });

  it("returns the correct part text for a docx package", () => {
    const packageId = "pkg-docx-001";
    const partPath = "word/document.xml";
    const partText = "<document/>";

    state.set(packageId, {
      kind: "docx",
      parts: new Map([[partPath, partText]]),
      originalUri: "file:///Users/foo/test.docx",
    });

    const uri = mockUri(`ooxml-docx://${packageId}/${partPath}`);
    expect(provider.provideTextDocumentContent(uri)).toBe(partText);
  });

  it("returns the correct part text for a pptx package", () => {
    const packageId = "pkg-pptx-001";
    const partPath = "ppt/presentation.xml";
    const partText = "<presentation/>";

    state.set(packageId, {
      kind: "pptx",
      parts: new Map([[partPath, partText]]),
      originalUri: "file:///Users/foo/test.pptx",
    });

    const uri = mockUri(`ooxml-pptx://${packageId}/${partPath}`);
    expect(provider.provideTextDocumentContent(uri)).toBe(partText);
  });

  it("returns empty string for a part path not in the package", () => {
    const packageId = "pkg-xlsx-002";

    state.set(packageId, {
      kind: "xlsx",
      parts: new Map([["xl/workbook.xml", "<workbook/>"]]),
      originalUri: "file:///Users/foo/test.xlsx",
    });

    const uri = mockUri(`ooxml-xlsx://${packageId}/xl/styles.xml`);
    expect(provider.provideTextDocumentContent(uri)).toBe("");
  });

  it("returns updated text after state is mutated", () => {
    const packageId = "pkg-xlsx-003";
    const partPath = "xl/workbook.xml";

    state.set(packageId, {
      kind: "xlsx",
      parts: new Map([[partPath, "<workbook v1/>"]]),
      originalUri: "file:///Users/foo/test.xlsx",
    });

    const uri = mockUri(`ooxml-xlsx://${packageId}/${partPath}`);
    expect(provider.provideTextDocumentContent(uri)).toBe("<workbook v1/>");

    // Mutate state in-place
    state.get(packageId)!.parts.set(partPath, "<workbook v2/>");

    expect(provider.provideTextDocumentContent(uri)).toBe("<workbook v2/>");
  });
});
