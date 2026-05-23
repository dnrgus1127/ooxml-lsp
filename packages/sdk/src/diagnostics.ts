/**
 * SDK-level diagnostic re-exports.
 *
 * Consumers can import diagnostic utilities directly from this sub-module
 * instead of the root index when they only need diagnostic tooling.
 */
export type {
  Diagnostic,
  DiagnosticPosition,
  DiagnosticRange,
} from "@ooxml-tools/ooxml-core";

export { DiagnosticSeverity, DIAG_CODES, createDiagnostic } from "@ooxml-tools/ooxml-core";
export type { DiagCode, CreateDiagnosticInput } from "@ooxml-tools/ooxml-core";
