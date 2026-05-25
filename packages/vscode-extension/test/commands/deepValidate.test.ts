import { describe, it, expect, vi } from "vitest";
import { registerDeepValidate } from "../../src/commands/deepValidate.js";
import { OoxmlExtensionState } from "../../src/state.js";
import { OOXML_DEEP_VALIDATE } from "@ooxml-tools/lsp-server";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeVscode(warn = vi.fn()) {
  return {
    window: {
      showWarningMessage: warn,
    },
  };
}

function makeState(packageId?: string) {
  const state = new OoxmlExtensionState();
  if (packageId !== undefined) {
    state.set(packageId, {
      kind: "docx",
      parts: new Map(),
      originalUri: "file:///doc.docx",
    });
  }
  return state;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("registerDeepValidate", () => {
  it("registers the ooxml.deepValidate command", () => {
    const state = makeState("pkg-1");
    const registerCommand = vi.fn().mockReturnValue({ dispose: vi.fn() });
    const client = { sendRequest: vi.fn().mockResolvedValue(undefined) };

    registerDeepValidate(registerCommand, state, () => client, makeVscode());

    expect(registerCommand).toHaveBeenCalledWith(
      "ooxml.deepValidate",
      expect.any(Function),
    );
  });

  it("sends OOXML_DEEP_VALIDATE request with active packageId", async () => {
    const state = makeState("pkg-1");
    const registerCommand = vi.fn().mockReturnValue({ dispose: vi.fn() });
    const sendRequest = vi.fn().mockResolvedValue(undefined);
    const client = { sendRequest };

    registerDeepValidate(registerCommand, state, () => client, makeVscode());

    const callback = registerCommand.mock.calls[0]![1] as () => Promise<void>;
    await callback();

    expect(sendRequest).toHaveBeenCalledWith(OOXML_DEEP_VALIDATE, { packageId: "pkg-1" });
  });

  it("shows warning when no client is available", async () => {
    const state = makeState("pkg-1");
    const registerCommand = vi.fn().mockReturnValue({ dispose: vi.fn() });
    const warn = vi.fn();

    registerDeepValidate(registerCommand, state, () => undefined, makeVscode(warn));

    const callback = registerCommand.mock.calls[0]![1] as () => Promise<void>;
    await callback();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("not running"));
  });

  it("shows warning when no package is open", async () => {
    const state = makeState(); // no packages
    const registerCommand = vi.fn().mockReturnValue({ dispose: vi.fn() });
    const warn = vi.fn();
    const client = { sendRequest: vi.fn().mockResolvedValue(undefined) };

    registerDeepValidate(registerCommand, state, () => client, makeVscode(warn));

    const callback = registerCommand.mock.calls[0]![1] as () => Promise<void>;
    await callback();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("No OOXML package"));
    expect(client.sendRequest).not.toHaveBeenCalled();
  });
});
