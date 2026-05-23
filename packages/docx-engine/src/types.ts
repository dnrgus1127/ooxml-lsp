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

// Circular import types are intentional and safe — TypeScript erases them at runtime.
import type { StyleIndex } from "./styles/index.js";
import type { NumberingIndex } from "./numbering/index.js";
import type { CommentIndex, FootnoteIndex, EndnoteIndex } from "./notes/index.js";

// ─── CommentInfo ─────────────────────────────────────────────────────────────

/**
 * A single `<w:comment>` entry from `word/comments.xml`.
 */
export interface CommentInfo {
  /** `w:id` attribute — matches `<w:commentReference w:id>` in document.xml. */
  commentId: number;
  /** `w:author` attribute. */
  author: string;
  /** `w:date` attribute (ISO 8601 string), if present. */
  date?: string;
  /** `w:initials` attribute, if present. */
  initials?: string;
  /** Plain-text content of the comment (all `<w:t>` text concatenated). */
  textContent: string;
  /** OPC part path of `word/comments.xml`. */
  partPath: string;
}

// ─── FootnoteInfo ─────────────────────────────────────────────────────────────

/**
 * A single `<w:footnote>` entry from `word/footnotes.xml`.
 */
export interface FootnoteInfo {
  /** `w:id` attribute. */
  footnoteId: number;
  /** `w:type` attribute (`"separator"`, `"continuationSeparator"`, or undefined for normal). */
  footnoteType?: string;
  /** Plain-text content of the footnote. */
  textContent: string;
  /** OPC part path. */
  partPath: string;
}

// ─── EndnoteInfo ─────────────────────────────────────────────────────────────

/**
 * A single `<w:endnote>` entry from `word/endnotes.xml`.
 */
export interface EndnoteInfo {
  /** `w:id` attribute. */
  endnoteId: number;
  /** `w:type` attribute, if present. */
  endnoteType?: string;
  /** Plain-text content of the endnote. */
  textContent: string;
  /** OPC part path. */
  partPath: string;
}

// ─── HeaderFooterInfo ─────────────────────────────────────────────────────────

/** Whether a part is a header (`<w:hdr>`) or footer (`<w:ftr>`). */
export type HeaderFooterKind = "header" | "footer";

/**
 * Minimal metadata extracted from a `word/header*.xml` or `word/footer*.xml` part.
 */
export interface HeaderFooterInfo {
  /** OPC part path. */
  partPath: string;
  /** Whether this is a header or footer. */
  kind: HeaderFooterKind;
  /** Plain-text content (all `<w:t>` text concatenated). */
  textContent: string;
}

// ─── StyleInfo ────────────────────────────────────────────────────────────────

/**
 * Parsed representation of a single `<w:style>` element from `word/styles.xml`.
 */
export interface StyleInfo {
  /** `w:styleId` attribute — unique identifier for this style. */
  styleId: string;
  /** `w:type` attribute — kind of style. */
  type: StyleType;
  /** Human-readable name from `<w:name w:val>`. */
  name: string;
  /** Whether this is the default style (`w:default="1"`). */
  isDefault: boolean;
  /** `<w:basedOn w:val>` — parent style to inherit from, if any. */
  basedOn?: string;
  /** `<w:next w:val>` — style to apply after pressing Enter. */
  next?: string;
  /** `<w:link w:val>` — linked counterpart style. */
  link?: string;
}

// ─── AbstractNumLevel ─────────────────────────────────────────────────────────

/**
 * A single level within an abstractNum definition (`<w:lvl>`).
 */
export interface AbstractNumLevel {
  /** 0-based level index (`w:ilvl`). */
  ilvl: number;
  /** Number format string (`<w:numFmt w:val>`), e.g. `"decimal"`, `"bullet"`. */
  numFmt: string;
  /** Level text template (`<w:lvlText w:val>`). */
  lvlText: string;
  /** Start value (`<w:start w:val>`). */
  start: number;
}

// ─── AbstractNum ─────────────────────────────────────────────────────────────

/**
 * An abstract numbering definition (`<w:abstractNum>`).
 */
export interface AbstractNum {
  /** `w:abstractNumId` attribute value. */
  abstractNumId: number;
  /** All levels defined for this abstract num. */
  levels: AbstractNumLevel[];
}

// ─── LevelOverride ───────────────────────────────────────────────────────────

/**
 * A level override from `<w:lvlOverride>` inside a `<w:num>`.
 */
export interface LevelOverride {
  /** 0-based level index (`w:ilvl`). */
  ilvl: number;
  /** Override start value from `<w:startOverride w:val>`. */
  startOverride?: number;
}

// ─── NumInstance ─────────────────────────────────────────────────────────────

/**
 * A concrete numbering instance (`<w:num>`).
 */
export interface NumInstance {
  /** `w:numId` attribute value. */
  numId: number;
  /** Referenced abstract num id from `<w:abstractNumId w:val>`. */
  abstractNumId: number;
  /** Level overrides from `<w:lvlOverride>` children. */
  levelOverrides: LevelOverride[];
}

// ─── DocumentGraph ────────────────────────────────────────────────────────────

/**
 * Fully-assembled semantic model of a docx document.
 * Produced by `analyzeDocx()`.
 */
export interface DocumentGraph {
  /** Semantic references extracted from `word/document.xml`. */
  document: DocumentPartInfo;
  /** Style definitions indexed by `styleId`. */
  styleIndex: StyleIndex;
  /** Numbering instances and abstract definitions. */
  numberingIndex: NumberingIndex;
  /** Comments from `word/comments.xml`, keyed by `commentId`. */
  commentIndex: CommentIndex;
  /** Footnotes from `word/footnotes.xml`, keyed by `footnoteId`. */
  footnoteIndex: FootnoteIndex;
  /** Endnotes from `word/endnotes.xml`, keyed by `endnoteId`. */
  endnoteIndex: EndnoteIndex;
  /** Parsed header and footer parts. */
  headerFooters: HeaderFooterInfo[];
}
