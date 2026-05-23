import { describe, expect, it } from "vitest";
import {
  brokenStyleRefs,
  brokenCommentRefs,
  brokenFootnoteRefs,
  brokenEndnoteRefs,
} from "../../src/diagnostics/rules.js";
import { StyleIndex } from "../../src/styles/index.js";
import { CommentIndex, EndnoteIndex, FootnoteIndex } from "../../src/notes/index.js";
import type {
  CommentInfo,
  CommentRef,
  EndnoteInfo,
  EndnoteRef,
  FootnoteInfo,
  FootnoteRef,
  StyleInfo,
  StyleUsage,
} from "../../src/types.js";

// ─── brokenStyleRefs ──────────────────────────────────────────────────────────

describe("brokenStyleRefs", () => {
  const normal: StyleInfo = {
    styleId: "Normal",
    type: "paragraph",
    name: "Normal",
    isDefault: true,
  };

  it("emits OXML003 for a missing style", () => {
    const usages: StyleUsage[] = [
      { styleId: "Missing", type: "paragraph", partPath: "word/document.xml" },
    ];
    const idx = StyleIndex.from([]);
    expect(brokenStyleRefs(usages, idx)).toHaveLength(1);
    expect(brokenStyleRefs(usages, idx)[0]?.code).toBe("OXML003");
  });

  it("returns no diagnostics when all styles exist", () => {
    const usages: StyleUsage[] = [
      { styleId: "Normal", type: "paragraph", partPath: "word/document.xml" },
    ];
    const idx = StyleIndex.from([normal]);
    expect(brokenStyleRefs(usages, idx)).toHaveLength(0);
  });

  it("deduplicates: same missing styleId emits one diagnostic", () => {
    const usages: StyleUsage[] = [
      { styleId: "Ghost", type: "paragraph", partPath: "word/document.xml" },
      { styleId: "Ghost", type: "character", partPath: "word/document.xml" },
    ];
    const idx = StyleIndex.from([]);
    expect(brokenStyleRefs(usages, idx)).toHaveLength(1);
  });

  it("reports each distinct missing styleId once", () => {
    const usages: StyleUsage[] = [
      { styleId: "A", type: "paragraph", partPath: "word/document.xml" },
      { styleId: "B", type: "paragraph", partPath: "word/document.xml" },
    ];
    const idx = StyleIndex.from([]);
    expect(brokenStyleRefs(usages, idx)).toHaveLength(2);
  });
});

// ─── brokenCommentRefs ────────────────────────────────────────────────────────

describe("brokenCommentRefs", () => {
  const comment: CommentInfo = {
    commentId: 1,
    author: "Alice",
    textContent: "text",
    partPath: "word/comments.xml",
  };

  it("emits DOCX001 for a missing comment", () => {
    const refs: CommentRef[] = [
      { commentId: 99, partPath: "word/document.xml" },
    ];
    const idx = CommentIndex.from([]);
    expect(brokenCommentRefs(refs, idx)).toHaveLength(1);
    expect(brokenCommentRefs(refs, idx)[0]?.code).toBe("DOCX001");
  });

  it("returns no diagnostics when comment exists", () => {
    const refs: CommentRef[] = [
      { commentId: 1, partPath: "word/document.xml" },
    ];
    const idx = CommentIndex.from([comment]);
    expect(brokenCommentRefs(refs, idx)).toHaveLength(0);
  });
});

// ─── brokenFootnoteRefs ───────────────────────────────────────────────────────

describe("brokenFootnoteRefs", () => {
  const footnote: FootnoteInfo = {
    footnoteId: 1,
    textContent: "text",
    partPath: "word/footnotes.xml",
  };

  it("emits DOCX002 for a missing footnote", () => {
    const refs: FootnoteRef[] = [
      { footnoteId: 99, partPath: "word/document.xml" },
    ];
    const idx = FootnoteIndex.from([]);
    expect(brokenFootnoteRefs(refs, idx)).toHaveLength(1);
    expect(brokenFootnoteRefs(refs, idx)[0]?.code).toBe("DOCX002");
  });

  it("returns no diagnostics when footnote exists", () => {
    const refs: FootnoteRef[] = [
      { footnoteId: 1, partPath: "word/document.xml" },
    ];
    const idx = FootnoteIndex.from([footnote]);
    expect(brokenFootnoteRefs(refs, idx)).toHaveLength(0);
  });
});

// ─── brokenEndnoteRefs ────────────────────────────────────────────────────────

describe("brokenEndnoteRefs", () => {
  const endnote: EndnoteInfo = {
    endnoteId: 1,
    textContent: "text",
    partPath: "word/endnotes.xml",
  };

  it("emits DOCX003 for a missing endnote", () => {
    const refs: EndnoteRef[] = [
      { endnoteId: 99, partPath: "word/document.xml" },
    ];
    const idx = EndnoteIndex.from([]);
    expect(brokenEndnoteRefs(refs, idx)).toHaveLength(1);
    expect(brokenEndnoteRefs(refs, idx)[0]?.code).toBe("DOCX003");
  });

  it("returns no diagnostics when endnote exists", () => {
    const refs: EndnoteRef[] = [
      { endnoteId: 1, partPath: "word/document.xml" },
    ];
    const idx = EndnoteIndex.from([endnote]);
    expect(brokenEndnoteRefs(refs, idx)).toHaveLength(0);
  });
});
