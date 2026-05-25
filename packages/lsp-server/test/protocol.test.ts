import { describe, it, expect } from "vitest";
import { unzipSync } from "fflate";
import type { Connection } from "vscode-languageserver/node.js";
import { brokenXlsxRelId } from "@ooxml-tools/test-fixtures";
import { createServer } from "../src/server.js";
import { OOXML_PACKAGE_LOADED } from "../src/protocol.js";
import type { PackageLoadedParams } from "../src/protocol.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

type RequestHandler = (params: unknown) => unknown | Promise<unknown>;

interface SentDiagnostics {
  uri: string;
  diagnostics: unknown[];
}

function buildProtocolMockConnection(): {
  connection: Connection;
  capturedRequests: Map<string, RequestHandler>;
  sentDiagnostics: SentDiagnostics[];
} {
  const capturedRequests = new Map<string, RequestHandler>();
  const sentDiagnostics: SentDiagnostics[] = [];

  const noop = () => undefined;

  const connection = {
    onInitialize: noop,
    onInitialized: noop,
    onRequest(method: string, handler: RequestHandler) {
      capturedRequests.set(method, handler);
    },
    onNotification: noop,
    onShutdown: noop,
    onExit: noop,
    onDidOpenTextDocument: noop,
    onDidChangeTextDocument: noop,
    onDidCloseTextDocument: noop,
    onWillSaveTextDocument: noop,
    onWillSaveTextDocumentWaitUntil: noop,
    onDidSaveTextDocument: noop,
    onDidChangeConfiguration: noop,
    onHover: noop,
    onDefinition: noop,
    onCompletion: noop,
    onCompletionResolve: noop,
    sendDiagnostics(params: SentDiagnostics) {
      sentDiagnostics.push(params);
    },
    sendNotification: noop,
    sendRequest: noop,
    listen: noop,
    console: { error: noop, warn: noop, info: noop, log: noop },
    window: {
      showErrorMessage: noop,
      showWarningMessage: noop,
      showInformationMessage: noop,
    },
    workspace: {
      getWorkspaceFolders: () => Promise.resolve(null),
      getConfiguration: () => Promise.resolve(null),
    },
    tracer: { log: noop },
    telemetry: { logEvent: noop },
    languages: {
      attachWorkDoneProgress: noop,
      createWorkDoneProgress: noop,
    },
    dispose: noop,
  } as unknown as Connection;

  return { connection, capturedRequests, sentDiagnostics };
}

/** Unzip an ArrayBuffer and convert each entry to a text part descriptor. */
function extractParts(
  buf: ArrayBuffer,
): Array<{ path: string; contentType: string; text: string }> {
  const files = unzipSync(new Uint8Array(buf));
  const decoder = new TextDecoder();
  return Object.entries(files).map(([path, data]) => ({
    path,
    contentType: path.endsWith(".rels")
      ? "application/vnd.openxmlformats-package.relationships+xml"
      : "application/xml",
    text: decoder.decode(data),
  }));
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe("ooxml/packageLoaded handler — broken xlsx fixture", () => {
  it("sends diagnostics with ooxml-xlsx:// URIs after loading broken fixture", async () => {
    const { connection, capturedRequests, sentDiagnostics } =
      buildProtocolMockConnection();

    createServer(connection);

    const handler = capturedRequests.get(OOXML_PACKAGE_LOADED);
    expect(handler).toBeDefined();

    const parts = extractParts(brokenXlsxRelId());
    const params: PackageLoadedParams = {
      packageId: "test-broken-xlsx",
      kind: "xlsx",
      parts,
    };

    await handler!(params);

    // At least one sendDiagnostics call should use the ooxml-xlsx:// scheme
    const xlsxUris = sentDiagnostics.filter((d) =>
      d.uri.startsWith("ooxml-xlsx://"),
    );
    expect(xlsxUris.length).toBeGreaterThan(0);
  });

  it("includes diagnostics for the broken workbook part", async () => {
    const { connection, capturedRequests, sentDiagnostics } =
      buildProtocolMockConnection();

    createServer(connection);

    const handler = capturedRequests.get(OOXML_PACKAGE_LOADED)!;
    const parts = extractParts(brokenXlsxRelId());

    await handler({ packageId: "test-broken-xlsx-2", kind: "xlsx", parts });

    // The workbook diagnostic (XLSX001 / workbookSheetRelMissing) fires
    // when the sheet r:id cannot be resolved — its partPath is "xl/workbook.xml".
    const workbookDiagEntry = sentDiagnostics.find((d) =>
      d.uri.includes("xl/workbook.xml"),
    );
    expect(workbookDiagEntry).toBeDefined();
    expect((workbookDiagEntry?.diagnostics ?? []).length).toBeGreaterThan(0);
  });
});
