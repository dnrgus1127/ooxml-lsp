import * as xmlParser from "@xml-tools/parser";
import * as xmlAst from "@xml-tools/ast";
import type { DocumentCstNode } from "@xml-tools/parser";

// ─── Public types extracted from the libraries ───────────────────────────────

/** The built XML AST document root (from @xml-tools/ast). */
export type XmlDocument = ReturnType<typeof xmlAst.buildAst>;

/** A single XML element node in the AST. */
export type XmlElement = NonNullable<XmlDocument["rootElement"]>;

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseXmlResult {
  /** The raw Chevrotain Concrete Syntax Tree. */
  cst: DocumentCstNode;
  /** The higher-level Abstract Syntax Tree. */
  ast: XmlDocument;
  lexErrors: ReturnType<typeof xmlParser.parse>["lexErrors"];
  parseErrors: ReturnType<typeof xmlParser.parse>["parseErrors"];
}

// ─── parseXml ────────────────────────────────────────────────────────────────

/**
 * Parses an XML string and returns both the CST and the higher-level AST.
 *
 * - Uses @xml-tools/parser (Chevrotain-based) for fault-tolerant parsing.
 * - DOCTYPE/DTD handling: @xml-tools/parser ignores DOCTYPE declarations
 *   by design — no XXE risk.
 * - parseErrors is non-empty for structurally invalid XML; the AST is still
 *   produced (partial/error-tolerant).
 */
export function parseXml(text: string): ParseXmlResult {
  const { cst, tokenVector, lexErrors, parseErrors } = xmlParser.parse(text);
  const ast = xmlAst.buildAst(cst as DocumentCstNode, tokenVector);
  return {
    cst: cst as DocumentCstNode,
    ast,
    lexErrors,
    parseErrors,
  };
}
