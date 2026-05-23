export type {
  ContentTypeMap,
  Diagnostic,
  DiagnosticPosition,
  DiagnosticRange,
  OoxmlPackage,
  OoxmlPart,
  PackageKind,
  Relationship,
  RelationshipGraph,
  RelationshipTargetMode,
} from "./types.js";

export { DiagnosticSeverity } from "./types.js";

export { DIAG_CODES, createDiagnostic } from "./diagnostics.js";
export type { CreateDiagnosticInput, DiagCode } from "./diagnostics.js";
