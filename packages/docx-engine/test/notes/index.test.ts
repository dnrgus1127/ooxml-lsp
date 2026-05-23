import { describe, expect, it } from "vitest";
import { CommentIndex, EndnoteIndex, FootnoteIndex } from "../../src/notes/index.js";
import type { CommentInfo, EndnoteInfo, FootnoteInfo } from "../../src/types.js";

// ─── CommentIndex ─────────────────────────────────────────────────────────────

describe("CommentIndex", () => {
  const c1: CommentInfo = {
    commentId: 1,
    author: "Alice",
    textContent: "First",
    partPath: "word/comments.xml",
  };
  const c2: CommentInfo = {
    commentId: 2,
    author: "Bob",
    textContent: "Second",
    partPath: "word/comments.xml",
  };

  it("stores comments by commentId", () => {
    const idx = CommentIndex.from([c1, c2]);
    expect(idx.byId.get(1)).toBe(c1);
    expect(idx.byId.get(2)).toBe(c2);
  });

  it("returns undefined for unknown id", () => {
    const idx = CommentIndex.from([c1]);
    expect(idx.byId.get(99)).toBeUndefined();
  });
});

// ─── FootnoteIndex ────────────────────────────────────────────────────────────

describe("FootnoteIndex", () => {
  const f1: FootnoteInfo = {
    footnoteId: 1,
    textContent: "Footnote one",
    partPath: "word/footnotes.xml",
  };
  const f2: FootnoteInfo = {
    footnoteId: 2,
    footnoteType: "separator",
    textContent: "",
    partPath: "word/footnotes.xml",
  };

  it("stores footnotes by footnoteId", () => {
    const idx = FootnoteIndex.from([f1, f2]);
    expect(idx.byId.get(1)).toBe(f1);
    expect(idx.byId.get(2)).toBe(f2);
  });

  it("returns undefined for unknown id", () => {
    const idx = FootnoteIndex.from([f1]);
    expect(idx.byId.get(99)).toBeUndefined();
  });
});

// ─── EndnoteIndex ─────────────────────────────────────────────────────────────

describe("EndnoteIndex", () => {
  const e1: EndnoteInfo = {
    endnoteId: 1,
    textContent: "Endnote one",
    partPath: "word/endnotes.xml",
  };

  it("stores endnotes by endnoteId", () => {
    const idx = EndnoteIndex.from([e1]);
    expect(idx.byId.get(1)).toBe(e1);
  });

  it("returns undefined for unknown id", () => {
    const idx = EndnoteIndex.from([e1]);
    expect(idx.byId.get(99)).toBeUndefined();
  });
});
