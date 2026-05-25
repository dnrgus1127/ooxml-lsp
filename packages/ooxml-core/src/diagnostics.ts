import type { Diagnostic, DiagnosticRange } from "./types.js";
import { DiagnosticSeverity } from "./types.js";

// ─── Known diagnostic codes ───────────────────────────────────────────────────

export const DIAG_CODES = {
  /** A relationship target referenced in a .rels file does not exist as a part. */
  MISSING_REL_TARGET: "OXML001",
  /** A part has no matching entry in [Content_Types].xml. */
  UNKNOWN_CONTENT_TYPE: "OXML002",
  /** A paragraph/run references a style ID not defined in styles.xml. */
  BROKEN_STYLE_REF: "OXML003",
  /** A slide references a slideLayout that does not exist. */
  BROKEN_LAYOUT_REF: "OXML004",
  /** A workbook sheet r:id has no matching relationship. */
  DANGLING_SHEET_REL: "OXML005",
  /** Required part is missing from the package. */
  MISSING_REQUIRED_PART: "OXML006",
  /** XML in a part is not well-formed. */
  MALFORMED_XML: "OXML007",
  /** A .rels file contains two Relationship elements with the same Id. */
  DUPLICATE_REL_ID: "OXML008",
  /** A style's basedOn chain contains a cycle. */
  BASEDON_CYCLE: "OXML009",
} as const;

export type DiagCode = (typeof DIAG_CODES)[keyof typeof DIAG_CODES];

// ─── Factory ──────────────────────────────────────────────────────────────────

export interface CreateDiagnosticInput {
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  source?: string;
  partPath?: string;
  range?: DiagnosticRange;
  xpath?: string;
}

/**
 * Creates a {@link Diagnostic} with all required fields.
 * Defaults `source` to `"ooxml-core"`.
 */
export function createDiagnostic(input: CreateDiagnosticInput): Diagnostic {
  return {
    severity: input.severity,
    code: input.code,
    message: input.message,
    source: input.source ?? "ooxml-core",
    ...(input.partPath !== undefined && { partPath: input.partPath }),
    ...(input.range !== undefined && { range: input.range }),
    ...(input.xpath !== undefined && { xpath: input.xpath }),
  };
}

// Re-export severity for convenience
export { DiagnosticSeverity };
