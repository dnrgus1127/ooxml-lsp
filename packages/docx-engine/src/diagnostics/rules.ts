import { DiagnosticSeverity, DIAG_CODES } from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { CommentRef, EndnoteRef, FootnoteRef, StyleUsage } from "../types.js";
import type { StyleIndex } from "../styles/index.js";
import type { CommentIndex, EndnoteIndex, FootnoteIndex } from "../notes/index.js";
import { DOCX_DIAG_CODES } from "./codes.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SOURCE = "docx-engine";

function diag(
  code: string,
  message: string,
  partPath?: string,
): Diagnostic {
  return {
    severity: DiagnosticSeverity.error,
    code,
    message,
    source: SOURCE,
    ...(partPath !== undefined && { partPath }),
  };
}

// ─── Rule: brokenStyleRefs ────────────────────────────────────────────────────

/**
 * Emits OXML003 for every style usage in `document.xml` that references a
 * `styleId` not present in the `StyleIndex`.
 *
 * Deduplicates: a missing `styleId` only generates one diagnostic regardless
 * of how many paragraphs/runs use it.
 */
export function brokenStyleRefs(
  styleUsages: StyleUsage[],
  styleIndex: StyleIndex,
): Diagnostic[] {
  const reported = new Set<string>();
  const diags: Diagnostic[] = [];

  for (const usage of styleUsages) {
    if (styleIndex.byId.has(usage.styleId)) continue;
    if (reported.has(usage.styleId)) continue;
    reported.add(usage.styleId);
    diags.push(
      diag(
        DIAG_CODES.BROKEN_STYLE_REF,
        `Style "${usage.styleId}" is used in "${usage.partPath}" but is not defined in styles.xml`,
        usage.partPath,
      ),
    );
  }

  return diags;
}

// ─── Rule: brokenCommentRefs ──────────────────────────────────────────────────

/**
 * Emits DOCX001 for every `<w:commentReference>` in `document.xml` that has
 * no matching entry in `comments.xml`.
 */
export function brokenCommentRefs(
  commentRefs: CommentRef[],
  commentIndex: CommentIndex,
): Diagnostic[] {
  return commentRefs
    .filter((ref) => !commentIndex.byId.has(ref.commentId))
    .map((ref) =>
      diag(
        DOCX_DIAG_CODES.BROKEN_COMMENT_REF,
        `Comment reference id="${ref.commentId}" in "${ref.partPath}" has no matching comment in comments.xml`,
        ref.partPath,
      ),
    );
}

// ─── Rule: brokenFootnoteRefs ─────────────────────────────────────────────────

/**
 * Emits DOCX002 for every `<w:footnoteReference>` in `document.xml` that has
 * no matching footnote entry in `footnotes.xml`.
 */
export function brokenFootnoteRefs(
  footnoteRefs: FootnoteRef[],
  footnoteIndex: FootnoteIndex,
): Diagnostic[] {
  return footnoteRefs
    .filter((ref) => !footnoteIndex.byId.has(ref.footnoteId))
    .map((ref) =>
      diag(
        DOCX_DIAG_CODES.BROKEN_FOOTNOTE_REF,
        `Footnote reference id="${ref.footnoteId}" in "${ref.partPath}" has no matching footnote in footnotes.xml`,
        ref.partPath,
      ),
    );
}

// ─── Rule: brokenEndnoteRefs ──────────────────────────────────────────────────

/**
 * Emits DOCX003 for every `<w:endnoteReference>` in `document.xml` that has
 * no matching endnote entry in `endnotes.xml`.
 */
export function brokenEndnoteRefs(
  endnoteRefs: EndnoteRef[],
  endnoteIndex: EndnoteIndex,
): Diagnostic[] {
  return endnoteRefs
    .filter((ref) => !endnoteIndex.byId.has(ref.endnoteId))
    .map((ref) =>
      diag(
        DOCX_DIAG_CODES.BROKEN_ENDNOTE_REF,
        `Endnote reference id="${ref.endnoteId}" in "${ref.partPath}" has no matching endnote in endnotes.xml`,
        ref.partPath,
      ),
    );
}
