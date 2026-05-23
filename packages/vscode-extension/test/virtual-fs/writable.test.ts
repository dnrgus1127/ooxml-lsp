import { describe, it, expect, vi, beforeEach } from "vitest";
import { OoxmlWritableContentProvider } from "../../src/virtual-fs/writable.ts";
import { OoxmlExtensionState } from "../../src/state.ts";
import type { LspClientLike } from "../../src/lsp/notify.ts";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeClient(): { client: LspClientLike; sendRequest: ReturnType<typeof vi.fn> } {
  const sendRequest = vi.fn().mockResolvedValue(null);
  return { client: { sendRequest }, sendRequest };
}

function makeEvent(
  uriStr: string,
  text: string,
): { document: { uri: { toString(): string }; getText(): string } } {
  return {
    document: {
      uri: { toString: () => uriStr },
      getText: () => text,
    },
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("OoxmlWritableContentProvider.handleTextDocumentChange", () => {
  let state: OoxmlExtensionState;

  beforeEach(() => {
    state = new OoxmlExtensionState();
    // Seed a package
    state.set("pkg-xlsx-01", {
      kind: "xlsx",
      parts: new Map([["xl/workbook.xml", "<workbook v0/>"]]),
      originalUri: "file:///foo/test.xlsx",
    });
  });

  it("updates state.parts when a virtual xlsx document changes", () => {
    const { client } = makeClient();
    const provider = new OoxmlWritableContentProvider(state, client);

    provider.handleTextDocumentChange(
      makeEvent("ooxml-xlsx://pkg-xlsx-01/xl/workbook.xml", "<workbook v1/>"),
    );

    expect(state.get("pkg-xlsx-01")!.parts.get("xl/workbook.xml")).toBe(
      "<workbook v1/>",
    );
  });

  it("calls client.sendRequest with ooxml/partUpdated method", () => {
    const { client, sendRequest } = makeClient();
    const provider = new OoxmlWritableContentProvider(state, client);

    provider.handleTextDocumentChange(
      makeEvent("ooxml-xlsx://pkg-xlsx-01/xl/workbook.xml", "<workbook v1/>"),
    );

    expect(sendRequest).toHaveBeenCalledOnce();
    expect(sendRequest.mock.calls[0]![0]).toBe("ooxml/partUpdated");
  });

  it("sends packageId, path, and text in the request params", () => {
    const { client, sendRequest } = makeClient();
    const provider = new OoxmlWritableContentProvider(state, client);

    provider.handleTextDocumentChange(
      makeEvent("ooxml-xlsx://pkg-xlsx-01/xl/styles.xml", "<styleSheet/>"),
    );

    const params = sendRequest.mock.calls[0]![1] as Record<string, unknown>;
    expect(params.packageId).toBe("pkg-xlsx-01");
    expect(params.path).toBe("xl/styles.xml");
    expect(params.text).toBe("<styleSheet/>");
  });

  it("is a no-op for non-OOXML URIs", () => {
    const { client, sendRequest } = makeClient();
    const provider = new OoxmlWritableContentProvider(state, client);

    provider.handleTextDocumentChange(
      makeEvent("file:///Users/foo/regular.xml", "<foo/>"),
    );

    expect(sendRequest).not.toHaveBeenCalled();
    // State unchanged
    expect(state.get("pkg-xlsx-01")!.parts.get("xl/workbook.xml")).toBe(
      "<workbook v0/>",
    );
  });

  it("register() attaches the listener to the provided event emitter", () => {
    const { client } = makeClient();
    const provider = new OoxmlWritableContentProvider(state, client);

    let capturedListener: ((e: unknown) => void) | undefined;
    const disposable = { dispose: vi.fn() };
    const onDidChange = (listener: (e: unknown) => void) => {
      capturedListener = listener;
      return disposable;
    };

    const d = provider.register(onDidChange);
    expect(d).toBe(disposable);

    // Fire the event via the captured listener.
    capturedListener!(
      makeEvent("ooxml-xlsx://pkg-xlsx-01/xl/workbook.xml", "<new/>"),
    );
    expect(state.get("pkg-xlsx-01")!.parts.get("xl/workbook.xml")).toBe("<new/>");
  });
});
