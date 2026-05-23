// ─── Docx-specific diagnostic codes ──────────────────────────────────────────

export const DOCX_DIAG_CODES = {
  /** A `<w:commentReference>` in document.xml has no matching comment in comments.xml. */
  BROKEN_COMMENT_REF: "DOCX001",
  /** A `<w:footnoteReference>` in document.xml has no matching footnote in footnotes.xml. */
  BROKEN_FOOTNOTE_REF: "DOCX002",
  /** A `<w:endnoteReference>` in document.xml has no matching endnote in endnotes.xml. */
  BROKEN_ENDNOTE_REF: "DOCX003",
} as const;

export type DocxDiagCode =
  (typeof DOCX_DIAG_CODES)[keyof typeof DOCX_DIAG_CODES];
