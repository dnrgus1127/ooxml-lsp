import type { Diagnostic as SdkDiagnostic } from "@ooxml-tools/sdk";
import { DiagnosticSeverity as SdkSeverity } from "@ooxml-tools/sdk";
import type { Diagnostic as LspDiagnostic } from "vscode-languageserver/node.js";
import { DiagnosticSeverity as LspSeverity } from "vscode-languageserver/node.js";

// ─── Sentinel range used when the SDK diagnostic has no range info ─────────────

const SENTINEL_RANGE: LspDiagnostic["range"] = {
  start: { line: 0, character: 0 },
  end: { line: 0, character: 0 },
};

// ─── Severity mapping ─────────────────────────────────────────────────────────

function mapSeverity(s: SdkSeverity): LspSeverity {
  switch (s) {
    case SdkSeverity.error:
      return LspSeverity.Error;
    case SdkSeverity.warning:
      return LspSeverity.Warning;
    case SdkSeverity.info:
      return LspSeverity.Information;
    case SdkSeverity.hint:
      return LspSeverity.Hint;
  }
}

// ─── toLspDiagnostic ─────────────────────────────────────────────────────────

/**
 * Converts an SDK {@link SdkDiagnostic} to an LSP {@link LspDiagnostic}.
 *
 * - Severity values are already numeric-compatible but the enum names differ.
 * - The SDK range is already LSP-shaped (0-based line/character).
 * - When no range is present, a `{0:0, 0:0}` sentinel is used.
 */
export function toLspDiagnostic(sdkDiag: SdkDiagnostic): LspDiagnostic {
  return {
    severity: mapSeverity(sdkDiag.severity),
    code: sdkDiag.code,
    message: sdkDiag.message,
    source: sdkDiag.source,
    range:
      sdkDiag.range !== undefined
        ? {
            start: {
              line: sdkDiag.range.start.line,
              character: sdkDiag.range.start.character,
            },
            end: {
              line: sdkDiag.range.end.line,
              character: sdkDiag.range.end.character,
            },
          }
        : SENTINEL_RANGE,
  };
}
