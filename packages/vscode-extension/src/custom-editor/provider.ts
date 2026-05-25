import type { OoxmlPackage, PackageKind } from "@ooxml-tools/sdk";
import { loadPackage as sdkLoadPackage } from "@ooxml-tools/sdk";
import { OoxmlExtensionState } from "../state.js";
import { sendPackageLoaded } from "../lsp/notify.js";
import type { LspClientLike } from "../lsp/notify.js";

// ─── Injectable vscode surface ────────────────────────────────────────────────

export interface VscodeUri {
  toString(): string;
  fsPath: string;
}

export interface CustomDocument {
  uri: VscodeUri;
  kind: PackageKind;
  packageId: string;
  dispose(): void;
}

export interface WebviewPanel {
  webview: { html: string };
}

export type ReadFileFn = (uri: VscodeUri) => Promise<Uint8Array>;
export type LoadPackageFn = (data: Uint8Array) => Promise<OoxmlPackage> | OoxmlPackage;

// ─── OoxmlCustomEditorProvider ────────────────────────────────────────────────

/**
 * VS Code CustomReadonlyEditorProvider for .xlsx, .docx, .pptx files.
 *
 * All vscode dependencies are injected so this class is unit-testable.
 *
 * viewTypes: "ooxml.xlsx", "ooxml.docx", "ooxml.pptx"
 */
export class OoxmlCustomEditorProvider {
  private readonly _state: OoxmlExtensionState;
  private readonly _client: LspClientLike;
  private readonly _readFile: ReadFileFn;
  private readonly _loadPackage: LoadPackageFn;

  constructor(
    state: OoxmlExtensionState,
    client: LspClientLike,
    readFile: ReadFileFn = _defaultReadFile,
    loadPkg: LoadPackageFn = _defaultLoadPackage,
  ) {
    this._state = state;
    this._client = client;
    this._readFile = readFile;
    this._loadPackage = loadPkg;
  }

  /**
   * Called by VS Code to open the underlying data model for a file.
   * Reads the bytes, loads the OOXML package, stores it in state, and
   * notifies the LSP server.
   */
  async openCustomDocument(uri: VscodeUri): Promise<CustomDocument> {
    const bytes = await this._readFile(uri);
    const pkg = await this._loadPackage(bytes);

    // packageId: encode the URI so it has no slashes (safe as URI authority).
    const packageId = encodeURIComponent(uri.toString());
    const { kind } = pkg;

    // Extract text parts from the OoxmlPackage.
    const decoder = new TextDecoder();
    const parts = new Map<string, string>();
    const partDescriptors: Array<{ path: string; contentType: string; text?: string }> = [];

    for (const [path, part] of pkg.parts) {
      let text: string | undefined;
      try {
        text = decoder.decode(part.data);
      } catch {
        // Binary part — skip text extraction.
      }
      if (text !== undefined) {
        parts.set(path, text);
        partDescriptors.push({ path, contentType: "application/xml", text });
      }
    }

    this._state.set(packageId, {
      kind,
      parts,
      originalUri: uri.toString(),
      pkg,
    });

    // Notify the LSP server about the newly loaded package.
    void sendPackageLoaded(this._client, packageId, kind, partDescriptors);

    return {
      uri,
      kind,
      packageId,
      dispose(): void {
        // Cleanup handled in closeCustomDocument (T32).
      },
    };
  }

  /**
   * Called by VS Code to populate the webview for an already-opened document.
   */
  resolveCustomEditor(document: CustomDocument, webviewPanel: WebviewPanel): void {
    const entry = this._state.get(document.packageId);
    const partCount = entry?.parts.size ?? 0;

    webviewPanel.webview.html = buildWebviewHtml({
      kind: document.kind,
      packageId: document.packageId,
      originalUri: document.uri.toString(),
      partCount,
    });
  }
}

// ─── Webview HTML builder ─────────────────────────────────────────────────────

function buildWebviewHtml(opts: {
  kind: PackageKind;
  packageId: string;
  originalUri: string;
  partCount: number;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>OOXML Package</title></head>
<body>
  <h1>OOXML Package Explorer</h1>
  <p><strong>Kind:</strong> ${opts.kind}</p>
  <p><strong>URI:</strong> ${opts.originalUri}</p>
  <p><strong>Parts:</strong> ${opts.partCount}</p>
  <button id="openExplorer">Open Package Explorer</button>
  <script>
    const vscode = acquireVsCodeApi();
    document.getElementById('openExplorer')?.addEventListener('click', () => {
      vscode.postMessage({ command: 'ooxml.openPackageExplorer' });
    });
  </script>
</body>
</html>`;
}

// ─── Default injectable implementations ───────────────────────────────────────

async function _defaultReadFile(uri: VscodeUri): Promise<Uint8Array> {
  // At runtime this is replaced by vscode.workspace.fs.readFile(uri).
  // This stub throws to force callers to always inject a real implementation
  // or a test double.
  throw new Error(
    `_defaultReadFile: vscode must be injected at runtime. URI=${uri.toString()}`,
  );
}

async function _defaultLoadPackage(data: Uint8Array): Promise<OoxmlPackage> {
  const { pkg } = await sdkLoadPackage(data);
  return pkg;
}
