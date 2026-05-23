import type { Diagnostic, OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { WorkbookGraph } from "@ooxml-tools/xlsx-engine";
import type { DocumentGraph } from "@ooxml-tools/docx-engine";
import type { PresentationGraph } from "@ooxml-tools/pptx-engine";
import { analyzeWorkbook } from "@ooxml-tools/xlsx-engine";
import { analyzeDocx } from "@ooxml-tools/docx-engine";
import { analyzePptx } from "@ooxml-tools/pptx-engine";

// ─── Result types ─────────────────────────────────────────────────────────────

export interface XlsxDispatchResult {
  kind: "xlsx";
  graph: WorkbookGraph;
  diagnostics: Diagnostic[];
}

export interface DocxDispatchResult {
  kind: "docx";
  graph: DocumentGraph;
  diagnostics: Diagnostic[];
}

export interface PptxDispatchResult {
  kind: "pptx";
  graph: PresentationGraph;
  diagnostics: Diagnostic[];
}

export interface UnknownDispatchResult {
  kind: "unknown";
  graph: null;
  diagnostics: Diagnostic[];
}

export type DispatchResult =
  | XlsxDispatchResult
  | DocxDispatchResult
  | PptxDispatchResult
  | UnknownDispatchResult;

// ─── dispatchAnalyze ──────────────────────────────────────────────────────────

/**
 * Routes a loaded {@link OoxmlPackage} to the appropriate engine's
 * `analyze*` function based on the package kind.
 *
 * @param pkg  A loaded OOXML package (kind already detected by `loadPackage`).
 * @returns    A {@link DispatchResult} with the kind-specific graph and diagnostics.
 */
export function dispatchAnalyze(pkg: OoxmlPackage): DispatchResult {
  switch (pkg.kind) {
    case "xlsx": {
      const { graph, diagnostics } = analyzeWorkbook(pkg);
      return { kind: "xlsx", graph, diagnostics };
    }
    case "docx": {
      const { graph, diagnostics } = analyzeDocx(pkg);
      return { kind: "docx", graph, diagnostics };
    }
    case "pptx": {
      const { graph, diagnostics } = analyzePptx(pkg);
      return { kind: "pptx", graph, diagnostics };
    }
    default:
      return { kind: "unknown", graph: null, diagnostics: [] };
  }
}
