import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { EndnoteInfo } from "../types.js";
import { collectText, getAttr } from "../util.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_PART_PATH = "word/endnotes.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseEndnotesResult {
  endnotes: EndnoteInfo[];
  diagnostics: Diagnostic[];
}

// ─── parseEndnotes ────────────────────────────────────────────────────────────

/**
 * Parses a `word/endnotes.xml` XML string and extracts all endnote entries.
 *
 * @param xml      Raw XML text of `word/endnotes.xml`.
 * @param partPath OPC part path, defaults to `"word/endnotes.xml"`.
 */
export function parseEndnotes(
  xml: string,
  partPath = DEFAULT_PART_PATH,
): ParseEndnotesResult {
  const diagnostics: Diagnostic[] = [];
  const endnotes: EndnoteInfo[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `endnotes.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return { endnotes, diagnostics };
  }

  walkElements(ast, (el) => {
    // <w:endnote> → local name "endnote"
    if (el.name !== "endnote") return;

    const idStr = getAttr(el, "w:id");
    if (idStr === undefined) return;

    const endnoteId = parseInt(idStr, 10);
    const endnoteType = getAttr(el, "w:type");
    const textContent = collectText(el);

    const info: EndnoteInfo = { endnoteId, textContent, partPath };
    if (endnoteType !== undefined) info.endnoteType = endnoteType;

    endnotes.push(info);
    return "skip";
  });

  return { endnotes, diagnostics };
}
