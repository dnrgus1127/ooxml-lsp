import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { CommentInfo } from "../types.js";
import { collectText, getAttr } from "../util.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_PART_PATH = "word/comments.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseCommentsResult {
  comments: CommentInfo[];
  diagnostics: Diagnostic[];
}

// ─── parseComments ────────────────────────────────────────────────────────────

/**
 * Parses a `word/comments.xml` XML string and extracts all comment entries.
 *
 * @param xml      Raw XML text of `word/comments.xml`.
 * @param partPath OPC part path, defaults to `"word/comments.xml"`.
 */
export function parseComments(
  xml: string,
  partPath = DEFAULT_PART_PATH,
): ParseCommentsResult {
  const diagnostics: Diagnostic[] = [];
  const comments: CommentInfo[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `comments.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return { comments, diagnostics };
  }

  walkElements(ast, (el) => {
    // <w:comment> → local name "comment"
    if (el.name !== "comment") return;

    const idStr = getAttr(el, "w:id");
    const author = getAttr(el, "w:author");

    if (idStr === undefined || author === undefined) return;

    const commentId = parseInt(idStr, 10);
    const date = getAttr(el, "w:date");
    const initials = getAttr(el, "w:initials");
    const textContent = collectText(el);

    const info: CommentInfo = { commentId, author, textContent, partPath };
    if (date !== undefined) info.date = date;
    if (initials !== undefined) info.initials = initials;

    comments.push(info);
    return "skip"; // text collected manually above
  });

  return { comments, diagnostics };
}
