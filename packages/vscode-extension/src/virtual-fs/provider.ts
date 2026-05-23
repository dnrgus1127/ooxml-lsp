import type { OoxmlExtensionState } from "../state.js";

// ─── URI helpers (mirrors lsp-server/src/dispatcher.ts) ──────────────────────

const FULL_PATTERN = /^ooxml-(?:xlsx|docx|pptx):\/\/([^/]+)\/(.+)$/;

function parsePackageIdAndPath(
  uri: string,
): { packageId: string; partPath: string } | undefined {
  const m = FULL_PATTERN.exec(uri);
  if (m === null) return undefined;
  return { packageId: m[1]!, partPath: m[2]! };
}

// ─── OoxmlContentProvider ─────────────────────────────────────────────────────

/**
 * VS Code TextDocumentContentProvider for OOXML virtual part documents.
 *
 * Registered for schemes: ooxml-xlsx, ooxml-docx, ooxml-pptx.
 *
 * URI format: `ooxml-${kind}://${packageId}/${partPath}`
 *
 * All vscode dependencies are injected so this class can be unit-tested
 * without a real VS Code host.
 */
export class OoxmlContentProvider {
  private readonly _state: OoxmlExtensionState;

  constructor(state: OoxmlExtensionState) {
    this._state = state;
  }

  /**
   * Called by VS Code when it needs the content for a virtual document.
   *
   * @param uri - A vscode.Uri whose `.toString()` matches the OOXML pattern.
   * @returns The part text, or an empty string when not found.
   */
  provideTextDocumentContent(uri: { toString(): string }): string {
    const uriStr = uri.toString();
    const parsed = parsePackageIdAndPath(uriStr);
    if (parsed === undefined) return "";

    const { packageId, partPath } = parsed;
    const pkg = this._state.get(packageId);
    if (pkg === undefined) return "";

    return pkg.parts.get(partPath) ?? "";
  }
}
