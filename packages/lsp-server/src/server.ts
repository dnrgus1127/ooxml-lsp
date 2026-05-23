import {
  createConnection,
  ProposedFeatures,
  TextDocuments,
  TextDocumentSyncKind,
} from "vscode-languageserver/node.js";
import type { Connection, InitializeResult } from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import { OoxmlWorkspace } from "./workspace.js";

// ─── createServer ─────────────────────────────────────────────────────────────

/**
 * Creates and wires up the OOXML Language Server.
 *
 * @param connection - Optional pre-built connection (for tests). When omitted
 *   a real stdio connection is created via {@link createConnection}.
 * @returns The active {@link Connection} (already listening when created here).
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

  // Attach document manager so text-sync events are tracked.
  documents.listen(conn);

  // Expose the workspace on the connection object for testability (T28/T29).
  (conn as Connection & { __workspace: OoxmlWorkspace }).__workspace = workspace;

  return conn;
}
