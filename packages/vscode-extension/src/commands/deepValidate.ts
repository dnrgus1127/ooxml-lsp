import { OOXML_DEEP_VALIDATE } from "@ooxml-tools/lsp-server";
import type { OoxmlExtensionState } from "../state.js";

// ─── Types (injectable vscode / client surface) ───────────────────────────────

export interface DeepValidateVscode {
  window: {
    activeTextEditor?: { document: { uri: { toString(): string } } } | undefined;
    showWarningMessage(message: string): void;
  };
}

export interface LspClientLike {
  sendRequest(method: string, params: unknown): Promise<unknown>;
}

// ─── registerDeepValidate ─────────────────────────────────────────────────────

/**
 * Registers the `ooxml.deepValidate` command.
 *
 * Finds the active package from extension state and sends an
 * `ooxml/deepValidate` request to the LSP server, which triggers an
 * immediate MS SDK validation bypassing debounce.
 */
export function registerDeepValidate(
  registerCommand: (
    command: string,
    callback: (...args: unknown[]) => unknown,
  ) => { dispose(): void },
  state: OoxmlExtensionState,
  getClient: () => LspClientLike | undefined,
  vscode: DeepValidateVscode,
): { dispose(): void } {
  return registerCommand("ooxml.deepValidate", async () => {
    const client = getClient();
    if (client === undefined) {
      vscode.window.showWarningMessage("OOXML: Language server is not running.");
      return;
    }

    // Find the first loaded package from state.
    const packageId = findActivePackageId(state);
    if (packageId === undefined) {
      vscode.window.showWarningMessage("OOXML: No OOXML package is currently open.");
      return;
    }

    await client.sendRequest(OOXML_DEEP_VALIDATE, { packageId });
  });
}

function findActivePackageId(state: OoxmlExtensionState): string | undefined {
  for (const [id] of state.entries()) {
    return id;
  }
  return undefined;
}
