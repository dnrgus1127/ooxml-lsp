import type { CommentInfo, FootnoteInfo, EndnoteInfo } from "../types.js";

// ─── CommentIndex ─────────────────────────────────────────────────────────────

/**
 * In-memory index of all comments from `word/comments.xml`.
 * Keyed by `commentId` for O(1) lookup when resolving `<w:commentReference>`.
 */
export class CommentIndex {
  readonly byId: Map<number, CommentInfo>;

  private constructor(byId: Map<number, CommentInfo>) {
    this.byId = byId;
  }

  static from(comments: CommentInfo[]): CommentIndex {
    const byId = new Map<number, CommentInfo>();
    for (const c of comments) byId.set(c.commentId, c);
    return new CommentIndex(byId);
  }
}

// ─── FootnoteIndex ────────────────────────────────────────────────────────────

/**
 * In-memory index of all footnotes from `word/footnotes.xml`.
 * Keyed by `footnoteId` for O(1) lookup when resolving `<w:footnoteReference>`.
 */
export class FootnoteIndex {
  readonly byId: Map<number, FootnoteInfo>;

  private constructor(byId: Map<number, FootnoteInfo>) {
    this.byId = byId;
  }

  static from(footnotes: FootnoteInfo[]): FootnoteIndex {
    const byId = new Map<number, FootnoteInfo>();
    for (const f of footnotes) byId.set(f.footnoteId, f);
    return new FootnoteIndex(byId);
  }
}

// ─── EndnoteIndex ─────────────────────────────────────────────────────────────

/**
 * In-memory index of all endnotes from `word/endnotes.xml`.
 * Keyed by `endnoteId` for O(1) lookup when resolving `<w:endnoteReference>`.
 */
export class EndnoteIndex {
  readonly byId: Map<number, EndnoteInfo>;

  private constructor(byId: Map<number, EndnoteInfo>) {
    this.byId = byId;
  }

  static from(endnotes: EndnoteInfo[]): EndnoteIndex {
    const byId = new Map<number, EndnoteInfo>();
    for (const e of endnotes) byId.set(e.endnoteId, e);
    return new EndnoteIndex(byId);
  }
}
