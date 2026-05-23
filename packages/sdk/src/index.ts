/**
 * @ooxml-tools/sdk — Public facade over @ooxml-tools/ooxml-core.
 *
 * This package re-exports the ooxml-core load API and types as the stable
 * surface for downstream consumers (LSP server, VS Code extension, CLI tools).
 * Engine-specific imports (xlsx/docx/pptx) are added here incrementally as
 * each engine package reaches stability.
 */

// ─── Load API ─────────────────────────────────────────────────────────────────

export { loadPackage, detectKind } from "@ooxml-tools/ooxml-core";

// ─── Package types ────────────────────────────────────────────────────────────

export type {
  OoxmlPackage,
  OoxmlPart,
  PackageKind,
} from "@ooxml-tools/ooxml-core";

// ─── Diagnostic types ─────────────────────────────────────────────────────────

export type {
  Diagnostic,
  DiagnosticPosition,
  DiagnosticRange,
} from "@ooxml-tools/ooxml-core";

export { DiagnosticSeverity, DIAG_CODES } from "@ooxml-tools/ooxml-core";

// ─── Relationship types ───────────────────────────────────────────────────────

export type {
  Relationship,
  RelationshipTargetMode,
  ResolvedRelationship,
} from "@ooxml-tools/ooxml-core";

export { RelationshipGraph } from "@ooxml-tools/ooxml-core";

// ─── Content-type types ───────────────────────────────────────────────────────

export { ContentTypeMap } from "@ooxml-tools/ooxml-core";
