import { OOXML_PART_UPDATED } from "@ooxml-tools/lsp-server";
import type { OoxmlExtensionState } from "../state.js";
import type { LspClientLike } from "../lsp/notify.js";

// ─── Types ────────────────────────────────────────────────────────────────────

const OOXML_SCHEMES = ["ooxml-xlsx", "ooxml-docx", "ooxml-pptx"] as const;
// Format A (new): ooxml-{kind}:/{base64url(packageId)}/{partPath}
// Format B (legacy): ooxml-{kind}://{packageId}/{partPath}
const FORMAT_A = /^ooxml-(?:xlsx|docx|pptx):\/([^/]+)\/(.+)$/;
const FORMAT_B = /^ooxml-(?:xlsx|docx|pptx):\/\/([^/]+)\/(.+)$/;

function parseOoxmlUriString(
  uriStr: string,
): { packageId: string; partPath: string } | undefined {
  const b = FORMAT_B.exec(uriStr);
  if (b !== null) {
    return { packageId: b[1]!, partPath: b[2]! };
  }
  const a = FORMAT_A.exec(uriStr);
  if (a !== null) {
    try {
      const packageId = Buffer.from(a[1]!, "base64url").toString();
      return { packageId, partPath: a[2]! };
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export interface TextDocumentChangeEventLike {
  document: {
    uri: { toString(): string };
    getText(): string;
  };
}

// ─── OoxmlWritableContentProvider ────────────────────────────────────────────

/**
 * Listens for changes to virtual OOXML part documents and:
 *  1. Updates `state.parts` with the new text.
 *  2. Sends an `ooxml/partUpdated` custom request to the LSP server.
 *
 * All vscode dependencies are injected so this class is unit-testable.
 */
export class OoxmlWritableContentProvider {
  private readonly _state: OoxmlExtensionState;
  private readonly _client: LspClientLike;

  constructor(state: OoxmlExtensionState, client: LspClientLike) {
    this._state = state;
    this._client = client;
  }

  /**
   * Handle a `vscode.workspace.onDidChangeTextDocument` event.
   * No-op when the URI is not an OOXML virtual document.
   */
  handleTextDocumentChange(event: TextDocumentChangeEventLike): void {
    const uriStr = event.document.uri.toString();
    if (!OOXML_SCHEMES.some((s) => uriStr.startsWith(s + ":"))) return;

    const parsed = parseOoxmlUriString(uriStr);
    if (parsed === undefined) return;

    const { packageId, partPath } = parsed;
    const text = event.document.getText();

    // 1. Update state.
    const entry = this._state.get(packageId);
    if (entry !== undefined) {
      entry.parts.set(partPath, text);
    }

    // 2. Notify LSP server (fire-and-forget).
    void this._client.sendRequest(OOXML_PART_UPDATED, {
      packageId,
      path: partPath,
      text,
    });
  }

  /**
   * Registers this provider with the injectable `onDidChangeTextDocument`
   * event emitter.
   *
   * @param onDidChange - The vscode event emitter (injectable for tests).
   * @returns A disposable that unregisters the listener.
   */
  register(
    onDidChange: (
      listener: (e: TextDocumentChangeEventLike) => void,
    ) => { dispose(): void },
  ): { dispose(): void } {
    return onDidChange((e) => this.handleTextDocumentChange(e));
  }
}
