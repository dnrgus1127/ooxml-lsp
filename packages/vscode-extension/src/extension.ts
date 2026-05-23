// VS Code extension entry point.
// This file is bundled with esbuild (CJS, external:vscode) — keep vscode
// imports at the top-level so the bundler can tree-shake correctly.
import * as vscode from "vscode";
import { LanguageClient } from "vscode-languageclient/node.js";
import { OoxmlExtensionState } from "./state.js";
import { OoxmlContentProvider } from "./virtual-fs/provider.js";
import { createLanguageClient } from "./client/index.js";
import { registerCommands } from "./commands/index.js";

// ─── Module-level state ───────────────────────────────────────────────────────

let client: ReturnType<typeof createLanguageClient> | undefined;

// ─── activate ─────────────────────────────────────────────────────────────────

export function activate(context: vscode.ExtensionContext): void {
  const state = new OoxmlExtensionState();

  // ── LSP Client ─────────────────────────────────────────────────────────────
  client = createLanguageClient(LanguageClient);
  void (client as LanguageClient).start();

  // ── Virtual document providers ─────────────────────────────────────────────
  const contentProvider = new OoxmlContentProvider(state);

  for (const scheme of ["ooxml-xlsx", "ooxml-docx", "ooxml-pptx"] as const) {
    context.subscriptions.push(
      vscode.workspace.registerTextDocumentContentProvider(
        scheme,
        contentProvider,
      ),
    );
  }

  // ── Commands ───────────────────────────────────────────────────────────────
  registerCommands(vscode, context, state);
}

// ─── deactivate ───────────────────────────────────────────────────────────────

export function deactivate(): Thenable<void> | undefined {
  if (client === undefined) return undefined;
  return (client as LanguageClient).stop();
}
