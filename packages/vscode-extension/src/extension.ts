// VS Code extension entry point.
// Bundled with esbuild (CJS, external:vscode) — keep top-level vscode imports
// so the bundler can tree-shake correctly.
import * as vscode from "vscode";
import { LanguageClient } from "vscode-languageclient/node.js";
import { OoxmlExtensionState } from "./state.js";
import { OoxmlContentProvider } from "./virtual-fs/provider.js";
import { createLanguageClient } from "./client/index.js";
import { registerCommands } from "./commands/index.js";
import { OoxmlCustomEditorProvider } from "./custom-editor/provider.js";
import { OoxmlPackageTreeProvider } from "./package-explorer/tree.js";

// ─── Module-level state ───────────────────────────────────────────────────────

let client: LanguageClient | undefined;

// ─── activate ─────────────────────────────────────────────────────────────────

export function activate(context: vscode.ExtensionContext): void {
  const state = new OoxmlExtensionState();

  // ── LSP Client ─────────────────────────────────────────────────────────────
  client = createLanguageClient(LanguageClient) as LanguageClient;
  void client.start();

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

  // ── Custom editor providers ────────────────────────────────────────────────
  const readFile: (uri: vscode.Uri) => Promise<Uint8Array> = (uri) =>
    vscode.workspace.fs.readFile(uri).then((u8) => new Uint8Array(u8));

  const customEditorProvider = new OoxmlCustomEditorProvider(
    state,
    client,
    readFile,
  );

  for (const viewType of ["ooxml.xlsx", "ooxml.docx", "ooxml.pptx"] as const) {
    context.subscriptions.push(
      vscode.window.registerCustomEditorProvider(
        viewType,
        {
          openCustomDocument: (uri, _openContext, _token) =>
            customEditorProvider.openCustomDocument(uri),
          resolveCustomEditor: (document, webviewPanel, _token) => {
            customEditorProvider.resolveCustomEditor(document, webviewPanel);
          },
        },
        { webviewOptions: { retainContextWhenHidden: true } },
      ),
    );
  }

  // ── Package Explorer TreeView ──────────────────────────────────────────────
  const treeProvider = new OoxmlPackageTreeProvider(state);

  context.subscriptions.push(
    vscode.window.createTreeView("ooxml.packageExplorer", {
      treeDataProvider: {
        getTreeItem: (el) => {
          const item = treeProvider.getTreeItem(el);
          return new vscode.TreeItem(
            item.label,
            item.collapsibleState as vscode.TreeItemCollapsibleState,
          );
        },
        getChildren: (el) => treeProvider.getChildren(el),
      },
    }),
  );

  // ── Commands ───────────────────────────────────────────────────────────────
  registerCommands(vscode, context, state);

  // Override openPackageExplorer command to also open the tree.
  context.subscriptions.push(
    vscode.commands.registerCommand("ooxml.openPackageExplorer", () => {
      void vscode.commands.executeCommand(
        "ooxml.packageExplorer.focus",
      );
    }),
  );
}

// ─── deactivate ───────────────────────────────────────────────────────────────

export function deactivate(): Thenable<void> | undefined {
  return client?.stop();
}
