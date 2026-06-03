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
  OOXML_DEEP_VALIDATE,
} from "./protocol.js";
import type {
  PackageLoadedParams,
  PartUpdatedParams,
  DeepValidateParams,
  FileFormatVersion,
} from "./protocol.js";
import { publishAllPartDiagnostics } from "./diagnostics/publish.js";
import { runSchemaDiagnostics } from "./diagnostics/schema.js";
import { createHoverProvider } from "./providers/hover.js";
import { createDefinitionProvider } from "./providers/definition.js";
import { createCompletionProvider } from "./providers/completion.js";
import { createFormattingProvider } from "./providers/formatting.js";
import type { Diagnostic, OoxmlPackage } from "@ooxml-tools/ooxml-core";
import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";
import type { MsValidator } from "@ooxml-tools/ms-validator";
import { createMsValidator } from "@ooxml-tools/ms-validator";
import type { MsValidatorOptions } from "@ooxml-tools/ms-validator";

// ─── Types ────────────────────────────────────────────────────────────────────

export type DeepValidateMode = "on-change" | "on-save" | "manual";

export interface ServerOptions {
  msValidator?: MsValidator;
  fileFormatVersion?: FileFormatVersion;
  deepValidate?: DeepValidateMode;
  enableMsValidator?: boolean;
  msValidatorBinPath?: string;
}

const TEXT_DECODER = new TextDecoder();
const MISSING_PART_PATTERN = /Part:\s*(\/[^"'`\r\n]+?)\s+doesn't exist in the package/i;

function findRelationshipPartReferencing(
  pkg: OoxmlPackage,
  targetPartPath: string,
): string | undefined {
  const normalizedTarget = targetPartPath.startsWith("/")
    ? targetPartPath.slice(1)
    : targetPartPath;

  for (const [partPath, part] of pkg.parts) {
    if (!partPath.endsWith(".rels")) continue;
    const text = TEXT_DECODER.decode(part.data);
    if (text.includes(`Target="${normalizedTarget}"`) || text.includes(`Target='${normalizedTarget}'`)) {
      return partPath;
    }
  }

  return undefined;
}

function diagnosticFromMsValidatorError(
  pkg: OoxmlPackage,
  error: unknown,
): Diagnostic | undefined {
  const message = error instanceof Error ? error.message : String(error);
  const match = MISSING_PART_PATTERN.exec(message);
  if (match === null) return undefined;

  const missingPartPath = match[1]!;
  const relsPartPath = findRelationshipPartReferencing(pkg, missingPartPath) ?? "_rels/.rels";

  return {
    severity: DiagnosticSeverity.error,
    code: "MSVAL_MISSING_PART",
    message: `Relationship target "${missingPartPath}" does not exist in the package`,
    source: "ms-validator",
    partPath: relsPartPath,
  };
}

// ─── createServer ─────────────────────────────────────────────────────────────

/**
 * Creates and wires up the OOXML Language Server.
 *
 * @param connection - Optional pre-built connection (for tests). When omitted
 *   a real stdio connection is created via {@link createConnection}.
 * @param options - Optional server options including injectable MsValidator.
 * @returns The active {@link Connection} (ready to listen).
 */
export function createServer(
  connection?: Connection,
  options: ServerOptions = {},
): Connection {
  const conn: Connection =
    connection ?? createConnection(ProposedFeatures.all);

  const documents = new TextDocuments(TextDocument);
  const workspace = new OoxmlWorkspace();

  // ── MsValidator state ──────────────────────────────────────────────────────
  let msValidator: MsValidator | undefined = options.msValidator;
  let fileFormatVersion: FileFormatVersion =
    options.fileFormatVersion ?? "Microsoft365";
  let deepValidateMode: DeepValidateMode = options.deepValidate ?? "on-change";
  let enableMsValidator = options.enableMsValidator ?? true;

  // debounce timers per packageId
  const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const DEBOUNCE_MS = 250;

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
        documentFormattingProvider: true,
      },
    };
  });

  // ── Start MsValidator sidecar (if not injected) ────────────────────────────
  conn.onInitialized(async () => {
    if (msValidator !== undefined || !enableMsValidator) return;
    try {
      const validatorOptions: MsValidatorOptions = {
        version: fileFormatVersion,
        onSlow: (durationMs) => {
          conn.console.warn(`ms-validator slow response: ${durationMs}ms`);
        },
        onUnavailable: () => {
          conn.console.warn("ms-validator permanently unavailable; disabling");
          enableMsValidator = false;
          msValidator = undefined;
        },
      };
      if (options.msValidatorBinPath !== undefined) {
        validatorOptions.binPath = options.msValidatorBinPath;
      }
      msValidator = await createMsValidator(validatorOptions);
    } catch (err) {
      conn.console.warn(`ms-validator unavailable: ${String(err)}`);
    }
  });

  // ── Helper: fire MS validation with debounce ───────────────────────────────
  function scheduleMsValidation(packageId: string): void {
    if (msValidator === undefined || !enableMsValidator) return;
    if (deepValidateMode === "manual") return;

    const existing = debounceTimers.get(packageId);
    if (existing !== undefined) clearTimeout(existing);

    const timer = setTimeout(() => {
      debounceTimers.delete(packageId);
      runMsValidation(packageId);
    }, DEBOUNCE_MS);
    debounceTimers.set(packageId, timer);
  }

  function runMsValidation(packageId: string): void {
    const validator = msValidator;
    if (validator === undefined) return;
    const entry = workspace.getEntry(packageId);
    if (entry === undefined) return;

    void validator.validatePackage(entry.pkg).then((diags) => {
      workspace.setMsDiagnostics(packageId, diags);
      publishAllPartDiagnostics(workspace, conn, packageId);
    }).catch((err: unknown) => {
      const diagnostic = diagnosticFromMsValidatorError(entry.pkg, err);
      if (diagnostic !== undefined) {
        workspace.setMsDiagnostics(packageId, [diagnostic]);
        publishAllPartDiagnostics(workspace, conn, packageId);
      }
      conn.console.warn(`ms-validator error for ${packageId}: ${String(err)}`);
    });
  }

  // ── Custom request: ooxml/packageLoaded ────────────────────────────────────
  conn.onRequest(
    OOXML_PACKAGE_LOADED,
    (params: PackageLoadedParams): void => {
      workspace.loadPackage(params.packageId, params.kind, params.parts);
      const entry = workspace.getEntry(params.packageId);
      if (entry !== undefined) {
        workspace.setSchemaDiagnostics(params.packageId, runSchemaDiagnostics(entry.pkg));
      }
      publishAllPartDiagnostics(workspace, conn, params.packageId);
      scheduleMsValidation(params.packageId);
    },
  );

  // ── Custom request: ooxml/partUpdated ─────────────────────────────────────
  conn.onRequest(
    OOXML_PART_UPDATED,
    (params: PartUpdatedParams): void => {
      workspace.updatePart(params.packageId, params.path, params.text);
      const entry = workspace.getEntry(params.packageId);
      if (entry !== undefined) {
        workspace.setSchemaDiagnostics(params.packageId, runSchemaDiagnostics(entry.pkg));
      }
      publishAllPartDiagnostics(workspace, conn, params.packageId);
      scheduleMsValidation(params.packageId);
    },
  );

  // ── Custom request: ooxml/deepValidate ────────────────────────────────────
  conn.onRequest(
    OOXML_DEEP_VALIDATE,
    (params: DeepValidateParams): void => {
      const existing = debounceTimers.get(params.packageId);
      if (existing !== undefined) {
        clearTimeout(existing);
        debounceTimers.delete(params.packageId);
      }
      runMsValidation(params.packageId);
    },
  );

  // ── Hover ──────────────────────────────────────────────────────────────────
  conn.onHover(createHoverProvider(workspace));

  // ── Definition ─────────────────────────────────────────────────────────────
  conn.onDefinition(createDefinitionProvider(workspace));

  // ── Completion ─────────────────────────────────────────────────────────────
  conn.onCompletion(createCompletionProvider(workspace));

  // ── Document Formatting ────────────────────────────────────────────────────
  conn.onDocumentFormatting(createFormattingProvider(documents));

  // ── Settings change ────────────────────────────────────────────────────────
  conn.onDidChangeConfiguration((change) => {
    const cfg = (change.settings as {
      ooxml?: {
        validation?: {
          fileFormatVersion?: FileFormatVersion;
          deepValidate?: DeepValidateMode;
          enableMsValidator?: boolean;
        };
      };
    })?.ooxml?.validation;

    if (cfg === undefined) return;
    if (cfg.fileFormatVersion !== undefined) {
      fileFormatVersion = cfg.fileFormatVersion;
    }
    if (cfg.deepValidate !== undefined) {
      deepValidateMode = cfg.deepValidate;
    }
    if (cfg.enableMsValidator !== undefined) {
      enableMsValidator = cfg.enableMsValidator;
    }
  });

  // Attach document manager so text-sync events are tracked.
  documents.listen(conn);

  // Expose internals on the connection object for testability.
  (conn as Connection & { __workspace: OoxmlWorkspace }).__workspace = workspace;
  (conn as Connection & { __msValidator: () => MsValidator | undefined }).__msValidator =
    () => msValidator;

  return conn;
}
