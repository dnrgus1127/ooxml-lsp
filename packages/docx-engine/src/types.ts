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
 * Top-level semantic model of a docx document (assembled in T20).
 * Additional indexes (StyleIndex, NumberingIndex, CommentIndex, …) are added
 * in T17 – T19.
 */
export interface DocumentGraph {
  document: DocumentPartInfo;
}
