import { describe, it, expect, vi, beforeEach } from "vitest";
import { savePackage, registerSavePackage } from "../../src/commands/save.ts";
import { OoxmlExtensionState } from "../../src/state.ts";
import type { OoxmlPackage, PackageKind } from "@ooxml-tools/sdk";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makePkg(kind: PackageKind = "xlsx"): OoxmlPackage {
  return {
    kind,
    parts: new Map([
      ["xl/workbook.xml", { path: "xl/workbook.xml", data: new TextEncoder().encode("<wb/>") }],
    ]),
    contentTypes: { defaults: {}, overrides: {} },
    relationships: {
      addRelationships: vi.fn(),
      getRelationships: vi.fn().mockReturnValue([]),
    } as unknown as OoxmlPackage["relationships"],
  };
}

function makeState(packageId = "pkg-001", kind: PackageKind = "xlsx") {
  const state = new OoxmlExtensionState();
  const pkg = makePkg(kind);
  state.set(packageId, {
    kind,
    parts: new Map([["xl/workbook.xml", "<workbook updated/>"]]),
    originalUri: "file:///foo/test.xlsx",
    pkg,
  });
  return { state, pkg };
}

// ─── savePackage tests ────────────────────────────────────────────────────────

describe("savePackage", () => {
  it("calls writeFile with serialized bytes", async () => {
    const { state } = makeState();
    const writeFile = vi.fn().mockResolvedValue(undefined);
    await savePackage("pkg-001", state, writeFile);
    expect(writeFile).toHaveBeenCalledOnce();
  });

  it("writes to the originalUri", async () => {
    const { state } = makeState();
    const writeFile = vi.fn().mockResolvedValue(undefined);
    await savePackage("pkg-001", state, writeFile);
    expect(writeFile.mock.calls[0]![0]).toBe("file:///foo/test.xlsx");
  });

  it("writes a Uint8Array (ZIP bytes)", async () => {
    const { state } = makeState();
    const writeFile = vi.fn().mockResolvedValue(undefined);
    await savePackage("pkg-001", state, writeFile);
    const bytes = writeFile.mock.calls[0]![1];
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect((bytes as Uint8Array).length).toBeGreaterThan(0);
  });

  it("applies text parts via updatePart before serializing", async () => {
    const { state } = makeState();
    const writeFile = vi.fn().mockResolvedValue(undefined);

    const updatePartFn = vi.fn().mockImplementation(
      (pkg: OoxmlPackage, _path: string, _text: string) => pkg,
    );
    const serializePkgFn = vi.fn().mockReturnValue(new Uint8Array([1, 2, 3]));

    await savePackage("pkg-001", state, writeFile, updatePartFn, serializePkgFn);

    // Called once per text part
    expect(updatePartFn).toHaveBeenCalledOnce();
    expect(updatePartFn.mock.calls[0]![1]).toBe("xl/workbook.xml");
    expect(updatePartFn.mock.calls[0]![2]).toBe("<workbook updated/>");

    expect(serializePkgFn).toHaveBeenCalledOnce();
  });

  it("is a no-op when packageId is unknown", async () => {
    const state = new OoxmlExtensionState();
    const writeFile = vi.fn().mockResolvedValue(undefined);
    await savePackage("nonexistent", state, writeFile);
    expect(writeFile).not.toHaveBeenCalled();
  });

  it("is a no-op when state entry has no pkg", async () => {
    const state = new OoxmlExtensionState();
    state.set("pkg-001", {
      kind: "xlsx",
      parts: new Map(),
      originalUri: "file:///foo/test.xlsx",
      // no pkg
    });
    const writeFile = vi.fn().mockResolvedValue(undefined);
    await savePackage("pkg-001", state, writeFile);
    expect(writeFile).not.toHaveBeenCalled();
  });
});

// ─── registerSavePackage tests ────────────────────────────────────────────────

describe("registerSavePackage", () => {
  it("registers the ooxml.savePackage command", () => {
    const state = new OoxmlExtensionState();
    const registerCommand = vi.fn().mockReturnValue({ dispose: vi.fn() });
    registerSavePackage(registerCommand, state, vi.fn());
    expect(registerCommand).toHaveBeenCalledWith(
      "ooxml.savePackage",
      expect.any(Function),
    );
  });
});
