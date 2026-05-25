import { describe, it, expect } from "vitest";
import type {
  Connection,
  InitializeParams,
  InitializeResult,
  ServerCapabilities,
} from "vscode-languageserver/node.js";
import { TextDocumentSyncKind } from "vscode-languageserver/node.js";
import { createServer } from "../src/server.js";

// ─── Minimal mock connection ──────────────────────────────────────────────────

type InitializeHandler = (
  params: InitializeParams,
) => InitializeResult | Promise<InitializeResult>;

/**
 * Builds a minimal stub of the LSP Connection interface.
 * We capture only the `onInitialize` handler so we can invoke it directly
 * without spinning up real stdio.
 */
function buildMockConnection(): {
  connection: Connection;
  triggerInitialize: (params?: Partial<InitializeParams>) => InitializeResult;
} {
  let capturedHandler: InitializeHandler | undefined;

  // All methods are no-ops except onInitialize which captures the handler.
  const noop = () => undefined;

  const connection = {
    onInitialize(handler: InitializeHandler) {
      capturedHandler = handler;
    },
    onInitialized: noop,
    onRequest: noop,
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
    sendDiagnostics: noop,
    sendNotification: noop,
    sendRequest: noop,
    listen: noop,
    console: {
      error: noop,
      warn: noop,
      info: noop,
      log: noop,
    },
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

  function triggerInitialize(params: Partial<InitializeParams> = {}): InitializeResult {
    if (capturedHandler === undefined) {
      throw new Error("onInitialize handler was never registered");
    }
    const defaultParams: InitializeParams = {
      processId: null,
      rootUri: null,
      capabilities: {},
      ...params,
    } as unknown as InitializeParams;

    const result = capturedHandler(defaultParams);
    // handler is synchronous in our impl — but handle promise just in case
    if (result instanceof Promise) {
      throw new Error("Expected synchronous result from onInitialize");
    }
    return result as InitializeResult;
  }

  return { connection, triggerInitialize };
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe("createServer smoke test", () => {
  it("registers an onInitialize handler", () => {
    const { connection, triggerInitialize } = buildMockConnection();
    createServer(connection);
    // should not throw — handler must have been registered
    const result = triggerInitialize();
    expect(result).toBeDefined();
  });

  it("returns textDocumentSync: Incremental", () => {
    const { connection, triggerInitialize } = buildMockConnection();
    createServer(connection);
    const result = triggerInitialize();
    expect(result.capabilities.textDocumentSync).toBe(
      TextDocumentSyncKind.Incremental,
    );
  });

  it("returns hoverProvider: true", () => {
    const { connection, triggerInitialize } = buildMockConnection();
    createServer(connection);
    const result = triggerInitialize();
    expect(result.capabilities.hoverProvider).toBe(true);
  });

  it("returns definitionProvider: true", () => {
    const { connection, triggerInitialize } = buildMockConnection();
    createServer(connection);
    const result = triggerInitialize();
    expect(result.capabilities.definitionProvider).toBe(true);
  });

  it("returns completionProvider with correct triggerCharacters", () => {
    const { connection, triggerInitialize } = buildMockConnection();
    createServer(connection);
    const result = triggerInitialize();
    const cp = result.capabilities.completionProvider;
    expect(cp).toBeDefined();
    const triggers = (cp as NonNullable<ServerCapabilities["completionProvider"]>)
      .triggerCharacters;
    expect(triggers).toEqual(expect.arrayContaining(["<", '"', "'", ":"]));
  });
});
