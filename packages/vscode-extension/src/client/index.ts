// import type is erased at runtime — avoids triggering vscode-languageclient's
// CJS require('vscode') during unit tests.
import type {
  LanguageClientOptions,
  ServerOptions,
} from "vscode-languageclient/node.js";

// ─── TransportKind (local copy of the stable enum values) ────────────────────
// Inlined so this module has zero runtime imports from vscode-languageclient,
// keeping it testable outside a VS Code host.

const TransportKind = { stdio: 0, ipc: 1, pipe: 2, socket: 3 } as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LanguageClientLike {
  start(): Promise<void> | void;
  stop(): Promise<void> | void;
}

export interface LanguageClientConstructor {
  new (
    id: string,
    name: string,
    serverOptions: ServerOptions,
    clientOptions: LanguageClientOptions,
  ): LanguageClientLike;
}

// ─── createLanguageClient ─────────────────────────────────────────────────────

/**
 * Creates a configured LanguageClient for the OOXML LSP server.
 *
 * @param Ctor - LanguageClient constructor (injectable — pass stub in tests).
 * @param serverModulePath - Path to the LSP server entry (injectable for
 *   tests; defaults to require.resolve('@ooxml-tools/lsp-server/dist/bin.js')).
 * @returns A configured LanguageClient instance (not yet started).
 */
export function createLanguageClient(
  Ctor: LanguageClientConstructor,
  serverModulePath?: string,
): LanguageClientLike {
  const serverModule =
    serverModulePath ??
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require.resolve("@ooxml-tools/lsp-server/dist/bin.js");

  const serverOptions: ServerOptions = {
    run: { module: serverModule, transport: TransportKind.stdio },
    debug: { module: serverModule, transport: TransportKind.stdio },
  };

  const clientOptions: LanguageClientOptions = {
    documentSelector: [
      { scheme: "ooxml-xlsx", language: "xml" },
      { scheme: "ooxml-docx", language: "xml" },
      { scheme: "ooxml-pptx", language: "xml" },
    ],
    synchronize: {
      configurationSection: "ooxml",
    },
  };

  return new Ctor(
    "ooxml-lsp",
    "OOXML Language Server",
    serverOptions,
    clientOptions,
  );
}
