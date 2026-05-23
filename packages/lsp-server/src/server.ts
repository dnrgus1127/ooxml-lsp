import {
  createConnection,
  ProposedFeatures,
  TextDocuments,
  TextDocumentSyncKind,
} from "vscode-languageserver/node.js";
import type { Connection, InitializeResult } from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import { OoxmlWorkspace } from "./workspace.js";
import {
  OOXML_PACKAGE_LOADED,
  OOXML_PART_UPDATED,
} from "./protocol.js";
import type { PackageLoadedParams, PartUpdatedParams } from "./protocol.js";
import { publishAllPartDiagnostics } from "./diagnostics/publish.js";
import { createHoverProvider } from "./providers/hover.js";
import { createDefinitionProvider } from "./providers/definition.js";
import { createCompletionProvider } from "./providers/completion.js";

// ─── createServer ─────────────────────────────────────────────────────────────

/**
 * Creates and wires up the OOXML Language Server.
 *
 * @param connection - Optional pre-built connection (for tests). When omitted
 *   a real stdio connection is created via {@link createConnection}.
 * @returns The active {@link Connection} (ready to listen).
 */
export function createServer(connection?: Connection): Connection {
  const conn: Connection =
    connection ?? createConnection(ProposedFeatures.all);

  const documents = new TextDocuments(TextDocument);
  const workspace = new OoxmlWorkspace();

  // ── initialize ─────────────────────────────────────────────────────────────
  conn.onInitialize((_params): InitializeResult => {
    return {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        hoverProvider: true,
        definitionProvider: true,
        completionProvider: {
          triggerCharacters: ["<", '"', "'", ":"],
        },
      },
    };
  });

  // ── Custom request: ooxml/packageLoaded ────────────────────────────────────
  conn.onRequest(
    OOXML_PACKAGE_LOADED,
    (params: PackageLoadedParams): void => {
      workspace.loadPackage(params.packageId, params.kind, params.parts);
      publishAllPartDiagnostics(workspace, conn, params.packageId);
    },
  );

  // ── Custom request: ooxml/partUpdated ─────────────────────────────────────
  conn.onRequest(
    OOXML_PART_UPDATED,
    (params: PartUpdatedParams): void => {
      workspace.updatePart(params.packageId, params.path, params.text);
      publishAllPartDiagnostics(workspace, conn, params.packageId);
    },
  );

  // ── Hover ──────────────────────────────────────────────────────────────────
  conn.onHover(createHoverProvider(workspace));

  // ── Definition ─────────────────────────────────────────────────────────────
  conn.onDefinition(createDefinitionProvider(workspace));

  // ── Completion ─────────────────────────────────────────────────────────────
  conn.onCompletion(createCompletionProvider(workspace));

  // Attach document manager so text-sync events are tracked.
  documents.listen(conn);

  // Expose the workspace on the connection object for testability.
  (conn as Connection & { __workspace: OoxmlWorkspace }).__workspace = workspace;

  return conn;
}
