// Circular import type is intentional and safe — TypeScript erases it at runtime.
// RelationshipGraph class is defined in relationships/graph.ts which imports
// Relationship and Diagnostic from this file.
import type { RelationshipGraph } from "./relationships/graph.js";

// ─── Package kind ─────────────────────────────────────────────────────────────

export type PackageKind = "docx" | "pptx" | "xlsx";

// ─── Parts ────────────────────────────────────────────────────────────────────

/** A single file within an OPC/OOXML ZIP package. */
export interface OoxmlPart {
  /** Absolute part path, e.g. "/word/document.xml" */
  path: string;
  /** Raw bytes of the part. */
  data: Uint8Array;
}

// ─── Relationships ────────────────────────────────────────────────────────────

export type RelationshipTargetMode = "Internal" | "External";

export interface Relationship {
  id: string;
  type: string;
  target: string;
  targetMode: RelationshipTargetMode;
}

// ─── Content Types ───────────────────────────────────────────────────────────

export interface ContentTypeMap {
  /** Extension → content-type, e.g. { "rels": "application/vnd..." } */
  defaults: Record<string, string>;
  /** Absolute part path → content-type */
  overrides: Record<string, string>;
}

// ─── Package ──────────────────────────────────────────────────────────────────

export interface OoxmlPackage {
  kind: PackageKind;
  /** Part path → OoxmlPart */
  parts: Map<string, OoxmlPart>;
  contentTypes: ContentTypeMap;
  relationships: RelationshipGraph;
}

// ─── Diagnostics ─────────────────────────────────────────────────────────────

/** LSP-compatible severity levels (lower number = higher severity). */
export enum DiagnosticSeverity {
  error = 1,
  warning = 2,
  info = 3,
  hint = 4,
}

export interface DiagnosticPosition {
  line: number;
  character: number;
}

export interface DiagnosticRange {
  start: DiagnosticPosition;
  end: DiagnosticPosition;
}

export interface Diagnostic {
  severity: DiagnosticSeverity;
  /** Short alphanumeric code, e.g. "OXML001" */
  code: string;
  message: string;
  /** Originating subsystem, defaults to "ooxml-core" */
  source: string;
  /** Part path where the issue was detected, if applicable */
  partPath?: string;
  /** Character range within the part XML, if available */
  range?: DiagnosticRange;
  /**
   * XPath into the part XML, when only an element location (not a precise
   * line/column) is known. Consumers can map this to a range by searching
   * the part text. Format: `/ns:element[1]/ns:child[2]`.
   */
  xpath?: string;
}
