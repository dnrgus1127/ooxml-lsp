import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { FootnoteInfo } from "../types.js";
import { collectText, getAttr } from "../util.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_PART_PATH = "word/footnotes.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseFootnotesResult {
  footnotes: FootnoteInfo[];
  diagnostics: Diagnostic[];
}

// ─── parseFootnotes ───────────────────────────────────────────────────────────

/**
 * Parses a `word/footnotes.xml` XML string and extracts all footnote entries.
 *
 * @param xml      Raw XML text of `word/footnotes.xml`.
 * @param partPath OPC part path, defaults to `"word/footnotes.xml"`.
 */
export function parseFootnotes(
  xml: string,
  partPath = DEFAULT_PART_PATH,
): ParseFootnotesResult {
  const diagnostics: Diagnostic[] = [];
  const footnotes: FootnoteInfo[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `footnotes.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return { footnotes, diagnostics };
  }

  walkElements(ast, (el) => {
    // <w:footnote> → local name "footnote"
    if (el.name !== "footnote") return;

    const idStr = getAttr(el, "w:id");
    if (idStr === undefined) return;

    const footnoteId = parseInt(idStr, 10);
    const footnoteType = getAttr(el, "w:type");
    const textContent = collectText(el);

    const info: FootnoteInfo = { footnoteId, textContent, partPath };
    if (footnoteType !== undefined) info.footnoteType = footnoteType;

    footnotes.push(info);
    return "skip";
  });

  return { footnotes, diagnostics };
}
