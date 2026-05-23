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

// ─── xlsx-engine ──────────────────────────────────────────────────────────────

export { analyzeWorkbook } from "@ooxml-tools/xlsx-engine";
export type { WorkbookGraph } from "@ooxml-tools/xlsx-engine";
export {
  hoverSharedString,
  hoverStyle as hoverXlsxStyle,
  hoverFormula,
} from "@ooxml-tools/xlsx-engine";
export {
  definitionOfRelId as definitionOfXlsxRelId,
  definitionOfStyle as definitionOfXlsxStyle,
  definitionOfSharedString,
} from "@ooxml-tools/xlsx-engine";

// ─── docx-engine ──────────────────────────────────────────────────────────────

export { analyzeDocx } from "@ooxml-tools/docx-engine";
export type { DocumentGraph } from "@ooxml-tools/docx-engine";
export {
  hoverStyle as hoverDocxStyle,
  hoverComment,
  hoverFootnote,
  hoverEndnote,
} from "@ooxml-tools/docx-engine";
export {
  definitionOfStyle as definitionOfDocxStyle,
  definitionOfComment,
  definitionOfFootnote,
  definitionOfEndnote,
} from "@ooxml-tools/docx-engine";

// ─── pptx-engine ──────────────────────────────────────────────────────────────

export { analyzePptx } from "@ooxml-tools/pptx-engine";
export type { PresentationGraph } from "@ooxml-tools/pptx-engine";
export {
  hoverThemeColor,
  hoverSlideInfo,
  hoverSlideChain,
  hoverPlaceholder,
} from "@ooxml-tools/pptx-engine";
export {
  definitionOfSlideLayout,
  definitionOfSlideMaster,
  definitionOfTheme,
  definitionOfThemeColorKey,
  definitionOfRelId as definitionOfPptxRelId,
} from "@ooxml-tools/pptx-engine";

// ─── SDK utilities ────────────────────────────────────────────────────────────

export { dispatchAnalyze } from "./dispatch.js";
export type { DispatchResult } from "./dispatch.js";

export { serializePackage } from "./serialize.js";

export { updatePart } from "./update.js";
