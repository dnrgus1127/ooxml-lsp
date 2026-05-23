import type { OoxmlExtensionState } from "../state.js";

// ─── Types (injectable vscode surface) ───────────────────────────────────────

export interface CommandsVscode {
  commands: {
    registerCommand(
      command: string,
      callback: (...args: unknown[]) => unknown,
    ): { dispose(): void };
  };
  window: {
    showInformationMessage(message: string): void;
  };
}

export interface ExtensionContextLike {
  subscriptions: { push(d: { dispose(): void }): void };
}

// ─── registerCommands ─────────────────────────────────────────────────────────

/**
 * Registers the OOXML extension commands.
 *
 * Command implementations are stubs in T30; real behaviour is wired in T31/T32.
 *
 * @param vscode - Injectable vscode namespace (real at runtime, mock in tests).
 * @param context - Extension context for subscription tracking.
 * @param _state  - Extension state (reserved for T31 wiring).
 */
export function registerCommands(
  vscode: CommandsVscode,
  context: ExtensionContextLike,
  _state: OoxmlExtensionState,
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("ooxml.openPackageExplorer", () => {
      vscode.window.showInformationMessage(
        "OOXML: Open Package Explorer (coming in T31)",
      );
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("ooxml.validate", () => {
      vscode.window.showInformationMessage("OOXML: Validate Package");
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("ooxml.reload", () => {
      vscode.window.showInformationMessage("OOXML: Reload Package");
    }),
  );
}
