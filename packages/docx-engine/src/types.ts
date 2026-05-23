// ─── StyleUsage ───────────────────────────────────────────────────────────────

/** Which kind of style element generated this usage. */
export type StyleType = "paragraph" | "character" | "table";

/**
 * A reference to a named style within document.xml.
 * Sourced from `<w:pStyle>`, `<w:rStyle>`, or `<w:tblStyle>` elements.
 */
export interface StyleUsage {
  /** The `w:val` attribute — the styleId being referenced. */
  styleId: string;
  /** Which style element produced this usage. */
  type: StyleType;
  /** OPC part path that contains this usage. */
  partPath: string;
}

// ─── NumberingUsage ───────────────────────────────────────────────────────────

/**
 * A `<w:numPr>` block in document.xml that references a numbering instance.
 */
export interface NumberingUsage {
  /** `<w:numId w:val>` — references a `<w:num>` in numbering.xml. */
  numId: number;
  /** `<w:ilvl w:val>` — 0-based list level. */
  ilvl: number;
  /** OPC part path that contains this usage. */
  partPath: string;
}

// ─── CommentRef ───────────────────────────────────────────────────────────────

/** A `<w:commentReference>` marker in document.xml. */
export interface CommentRef {
  /** `<w:commentReference w:id>` value. */
  commentId: number;
  /** OPC part path that contains this reference. */
  partPath: string;
}

// ─── FootnoteRef ──────────────────────────────────────────────────────────────

/** A `<w:footnoteReference>` marker in document.xml. */
export interface FootnoteRef {
  /** `<w:footnoteReference w:id>` value. */
  footnoteId: number;
  /** OPC part path that contains this reference. */
  partPath: string;
}

// ─── EndnoteRef ───────────────────────────────────────────────────────────────

/** An `<w:endnoteReference>` marker in document.xml. */
export interface EndnoteRef {
  /** `<w:endnoteReference w:id>` value. */
  endnoteId: number;
  /** OPC part path that contains this reference. */
  partPath: string;
}

// ─── SectionInfo ─────────────────────────────────────────────────────────────

/**
 * Minimal section metadata derived from a `<w:sectPr>` element.
 * Page dimensions are in twentieths of a point (EMU-like unit used by Word).
 */
export interface SectionInfo {
  /** 0-based section index in document order. */
  index: number;
  /** Page width from `<w:pgSz w:w>`, in twentieths of a point. */
  pageWidth: number | undefined;
  /** Page height from `<w:pgSz w:h>`, in twentieths of a point. */
  pageHeight: number | undefined;
}

// ─── DocumentPartInfo ─────────────────────────────────────────────────────────

/**
 * All semantic references extracted from a single `word/document.xml` part.
 * Produced by {@link parseDocumentXml}.
 */
export interface DocumentPartInfo {
  /** OPC part path (usually `"word/document.xml"`). */
  partPath: string;
  /** Sections derived from `<w:sectPr>` elements (at least one). */
  sections: SectionInfo[];
  /** All paragraph / character / table style usages. */
  styleUsages: StyleUsage[];
  /** All numbering (`<w:numPr>`) usages. */
  numberingUsages: NumberingUsage[];
  /** All `<w:commentReference>` elements. */
  commentRefs: CommentRef[];
  /** All `<w:footnoteReference>` elements. */
  footnoteRefs: FootnoteRef[];
  /** All `<w:endnoteReference>` elements. */
  endnoteRefs: EndnoteRef[];
}

// ─── DocumentGraph ────────────────────────────────────────────────────────────

/**
 * Top-level semantic model of a docx document (assembled in T20).
 * Additional indexes (StyleIndex, NumberingIndex, CommentIndex, …) are added
 * in T17 – T19.
 */
export interface DocumentGraph {
  document: DocumentPartInfo;
}
