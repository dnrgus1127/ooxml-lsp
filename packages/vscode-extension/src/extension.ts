// VS Code extension entry point.
// Bundled with esbuild (CJS, external:vscode) — keep top-level vscode imports
// so the bundler can tree-shake correctly.
import * as vscode from "vscode";
import { LanguageClient } from "vscode-languageclient/node.js";
import { OoxmlExtensionState } from "./state.js";
import { OoxmlFileSystemProvider } from "./virtual-fs/filesystem.js";
import { OoxmlWritableContentProvider } from "./virtual-fs/writable.js";
import { createLanguageClient } from "./client/index.js";
import { registerCommands } from "./commands/index.js";
import { registerSavePackage } from "./commands/save.js";
import { registerSaveAs } from "./commands/save-as.js";
import { OoxmlCustomEditorProvider } from "./custom-editor/provider.js";
import { OoxmlPackageTreeProvider, type TreeNode } from "./package-explorer/tree.js";
import { virtualUriFor } from "@ooxml-tools/lsp-server";

// ─── Module-level state ───────────────────────────────────────────────────────

let client: LanguageClient | undefined;

// ─── activate ─────────────────────────────────────────────────────────────────

export function activate(context: vscode.ExtensionContext): void {
  const state = new OoxmlExtensionState();

  // ── LSP Client ─────────────────────────────────────────────────────────────
  client = createLanguageClient(LanguageClient) as LanguageClient;
  void client.start();

  // ── Virtual file system providers (read/write) ─────────────────────────────
  const fsProvider = new OoxmlFileSystemProvider(state);

  for (const scheme of ["ooxml-xlsx", "ooxml-docx", "ooxml-pptx"] as const) {
    context.subscriptions.push(
      vscode.workspace.registerFileSystemProvider(scheme, fsProvider, {
        isCaseSensitive: true,
        isReadonly: false,
      }),
    );
  }

  // ── Writable provider (tracks edits to virtual docs → LSP + state) ─────────
  const writableProvider = new OoxmlWritableContentProvider(state, client);
  context.subscriptions.push(
    writableProvider.register((listener) =>
      vscode.workspace.onDidChangeTextDocument(listener),
    ),
  );

  // ── Custom editor providers ────────────────────────────────────────────────
  const writeFileFn = async (uri: string, content: Uint8Array) => {
    await vscode.workspace.fs.writeFile(vscode.Uri.parse(uri), content);
  };

  const readFile = (uri: vscode.Uri) =>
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
          openCustomDocument: async (uri, _openContext, _token) => {
            const doc = await customEditorProvider.openCustomDocument(uri);
            treeChangeEmitter.fire();
            return doc;
          },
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
  const treeChangeEmitter = new vscode.EventEmitter<TreeNode | undefined | null | void>();
  context.subscriptions.push(treeChangeEmitter);

  context.subscriptions.push(
    vscode.window.createTreeView("ooxml.packageExplorer", {
      treeDataProvider: {
        onDidChangeTreeData: treeChangeEmitter.event,
        getTreeItem: (el) => {
          const item = treeProvider.getTreeItem(el);
          const treeItem = new vscode.TreeItem(
            item.label,
            item.collapsibleState as vscode.TreeItemCollapsibleState,
          );
          if (el.type === "part") {
            const encodedId = Buffer.from(el.packageId).toString("base64url");
            const uri = vscode.Uri.from({
              scheme: `ooxml-${el.kind}`,
              path: `/${encodedId}/${el.partPath}`,
            });
            treeItem.resourceUri = uri;
            treeItem.command = {
              command: "vscode.open",
              title: "Open Part",
              arguments: [uri],
            };
          }
          return treeItem;
        },
        getChildren: (el) => treeProvider.getChildren(el),
      },
    }),
  );

  // ── Commands ───────────────────────────────────────────────────────────────
  registerCommands(vscode, context, state);

  context.subscriptions.push(
    vscode.commands.registerCommand("ooxml.openPackageExplorer", () => {
      void vscode.commands.executeCommand("ooxml.packageExplorer.focus");
    }),
  );

  context.subscriptions.push(
    registerSavePackage(
      (cmd, fn) => vscode.commands.registerCommand(cmd, fn),
      state,
      writeFileFn,
    ),
  );

  context.subscriptions.push(
    registerSaveAs(
      (cmd, fn) => vscode.commands.registerCommand(cmd, fn),
      state,
      (opts) =>
        vscode.window.showSaveDialog({
          defaultUri: opts.defaultUri
            ? vscode.Uri.parse(opts.defaultUri)
            : undefined,
          filters: opts.filters,
        }),
      writeFileFn,
    ),
  );
}

// ─── deactivate ───────────────────────────────────────────────────────────────

export function deactivate(): Thenable<void> | undefined {
  return client?.stop();
}
