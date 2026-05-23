import { describe, it, expect, vi, beforeEach } from "vitest";
import { OoxmlCustomEditorProvider } from "../../src/custom-editor/provider.ts";
import { OoxmlExtensionState } from "../../src/state.ts";
import type { VscodeUri, LoadPackageFn, ReadFileFn } from "../../src/custom-editor/provider.ts";
import type { OoxmlPackage, PackageKind } from "@ooxml-tools/sdk";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeUri(str: string): VscodeUri {
  return { toString: () => str, fsPath: str.replace("file://", "") };
}

function makePackage(kind: PackageKind, parts: Record<string, string> = {}): OoxmlPackage {
  const encoder = new TextEncoder();
  return {
    kind,
    parts: new Map(
      Object.entries(parts).map(([path, text]) => [
        path,
        { path, data: encoder.encode(text) },
      ]),
    ),
    contentTypes: { defaults: {}, overrides: {} },
    relationships: {
      addRelationships: vi.fn(),
      getRelationships: vi.fn().mockReturnValue([]),
    } as unknown as OoxmlPackage["relationships"],
  };
}

function makeClient() {
  return { sendRequest: vi.fn().mockResolvedValue(null) };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("OoxmlCustomEditorProvider.openCustomDocument", () => {
  let state: OoxmlExtensionState;

  beforeEach(() => {
    state = new OoxmlExtensionState();
  });

  it("stores xlsx kind in state after opening an xlsx file", async () => {
    const pkg = makePackage("xlsx", { "xl/workbook.xml": "<workbook/>" });
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array([1, 2]));
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const uri = makeUri("file:///Users/foo/test.xlsx");

    const doc = await provider.openCustomDocument(uri);

    expect(doc.kind).toBe("xlsx");
    const stored = state.get(doc.packageId);
    expect(stored?.kind).toBe("xlsx");
  });

  it("stores docx kind in state after opening a docx file", async () => {
    const pkg = makePackage("docx", { "word/document.xml": "<document/>" });
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array());
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const uri = makeUri("file:///Users/foo/test.docx");

    const doc = await provider.openCustomDocument(uri);

    expect(doc.kind).toBe("docx");
    expect(state.get(doc.packageId)?.kind).toBe("docx");
  });

  it("stores pptx kind in state after opening a pptx file", async () => {
    const pkg = makePackage("pptx", { "ppt/presentation.xml": "<presentation/>" });
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array());
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const uri = makeUri("file:///Users/foo/test.pptx");

    const doc = await provider.openCustomDocument(uri);

    expect(doc.kind).toBe("pptx");
    expect(state.get(doc.packageId)?.kind).toBe("pptx");
  });

  it("calls readFile with the document URI", async () => {
    const pkg = makePackage("xlsx");
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array());
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const uri = makeUri("file:///Users/foo/test.xlsx");

    await provider.openCustomDocument(uri);

    expect(readFile).toHaveBeenCalledWith(uri);
  });

  it("stores extracted text parts in state", async () => {
    const pkg = makePackage("xlsx", {
      "xl/workbook.xml": "<workbook/>",
      "xl/styles.xml": "<styleSheet/>",
    });
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array());
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const doc = await provider.openCustomDocument(makeUri("file:///foo/test.xlsx"));

    const stored = state.get(doc.packageId)!;
    expect(stored.parts.get("xl/workbook.xml")).toBe("<workbook/>");
    expect(stored.parts.get("xl/styles.xml")).toBe("<styleSheet/>");
  });

  it("encodes the packageId so it contains no slashes", async () => {
    const pkg = makePackage("xlsx");
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array());
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const doc = await provider.openCustomDocument(makeUri("file:///Users/foo/test.xlsx"));

    expect(doc.packageId).not.toContain("/");
  });
});

describe("OoxmlCustomEditorProvider.resolveCustomEditor", () => {
  it("sets webview HTML containing the kind", async () => {
    const state = new OoxmlExtensionState();
    const pkg = makePackage("pptx", { "ppt/presentation.xml": "<p/>" });
    const readFile: ReadFileFn = vi.fn().mockResolvedValue(new Uint8Array());
    const loadPkg: LoadPackageFn = vi.fn().mockResolvedValue(pkg);

    const provider = new OoxmlCustomEditorProvider(state, makeClient(), readFile, loadPkg);
    const doc = await provider.openCustomDocument(makeUri("file:///foo/test.pptx"));

    const webviewPanel = { webview: { html: "" } };
    provider.resolveCustomEditor(doc, webviewPanel);

    expect(webviewPanel.webview.html).toContain("pptx");
  });
});
