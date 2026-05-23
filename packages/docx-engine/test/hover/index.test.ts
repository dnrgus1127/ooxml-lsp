import { describe, expect, it } from "vitest";
import {
  hoverComment,
  hoverEndnote,
  hoverFootnote,
  hoverStyle,
} from "../../src/hover/index.js";
import { StyleIndex } from "../../src/styles/index.js";
import { NumberingIndex } from "../../src/numbering/index.js";
import { CommentIndex, EndnoteIndex, FootnoteIndex } from "../../src/notes/index.js";
import type {
  CommentInfo,
  DocumentGraph,
  EndnoteInfo,
  FootnoteInfo,
  StyleInfo,
} from "../../src/types.js";

// ─── Fixture graph builder ────────────────────────────────────────────────────

function makeGraph(overrides: Partial<DocumentGraph> = {}): DocumentGraph {
  return {
    document: {
      partPath: "word/document.xml",
      sections: [],
      styleUsages: [],
      numberingUsages: [],
      commentRefs: [],
      footnoteRefs: [],
      endnoteRefs: [],
    },
    styleIndex: StyleIndex.from([]),
    numberingIndex: NumberingIndex.from([], []),
    commentIndex: CommentIndex.from([]),
    footnoteIndex: FootnoteIndex.from([]),
    endnoteIndex: EndnoteIndex.from([]),
    headerFooters: [],
    ...overrides,
  };
}

// ─── hoverStyle ───────────────────────────────────────────────────────────────

describe("hoverStyle", () => {
  const normal: StyleInfo = {
    styleId: "Normal",
    type: "paragraph",
    name: "Normal",
    isDefault: true,
  };
  const heading1: StyleInfo = {
    styleId: "Heading1",
    type: "paragraph",
    name: "heading 1",
    isDefault: false,
    basedOn: "Normal",
  };

  it("returns style and chain for known styleId", () => {
    const graph = makeGraph({
      styleIndex: StyleIndex.from([normal, heading1]),
    });
    const result = hoverStyle(graph, "Heading1");
    expect(result?.style.styleId).toBe("Heading1");
    expect(result?.chain).toHaveLength(2);
    expect(result?.chain[0]?.styleId).toBe("Heading1");
    expect(result?.chain[1]?.styleId).toBe("Normal");
  });

  it("chain has single entry for root style", () => {
    const graph = makeGraph({ styleIndex: StyleIndex.from([normal]) });
    const result = hoverStyle(graph, "Normal");
    expect(result?.chain).toHaveLength(1);
  });

  it("returns undefined for unknown styleId", () => {
    const graph = makeGraph({ styleIndex: StyleIndex.from([normal]) });
    expect(hoverStyle(graph, "Ghost")).toBeUndefined();
  });
});

// ─── hoverComment ─────────────────────────────────────────────────────────────

describe("hoverComment", () => {
  const comment: CommentInfo = {
    commentId: 1,
    author: "Alice",
    textContent: "A comment",
    partPath: "word/comments.xml",
  };

  it("returns CommentInfo for known commentId", () => {
    const graph = makeGraph({ commentIndex: CommentIndex.from([comment]) });
    expect(hoverComment(graph, 1)).toBe(comment);
  });

  it("returns undefined for unknown commentId", () => {
    const graph = makeGraph({ commentIndex: CommentIndex.from([comment]) });
    expect(hoverComment(graph, 99)).toBeUndefined();
  });
});

// ─── hoverFootnote ────────────────────────────────────────────────────────────

describe("hoverFootnote", () => {
  const footnote: FootnoteInfo = {
    footnoteId: 1,
    textContent: "A footnote",
    partPath: "word/footnotes.xml",
  };

  it("returns FootnoteInfo for known footnoteId", () => {
    const graph = makeGraph({ footnoteIndex: FootnoteIndex.from([footnote]) });
    expect(hoverFootnote(graph, 1)).toBe(footnote);
  });

  it("returns undefined for unknown footnoteId", () => {
    const graph = makeGraph({ footnoteIndex: FootnoteIndex.from([footnote]) });
    expect(hoverFootnote(graph, 99)).toBeUndefined();
  });
});

// ─── hoverEndnote ─────────────────────────────────────────────────────────────

describe("hoverEndnote", () => {
  const endnote: EndnoteInfo = {
    endnoteId: 1,
    textContent: "An endnote",
    partPath: "word/endnotes.xml",
  };

  it("returns EndnoteInfo for known endnoteId", () => {
    const graph = makeGraph({ endnoteIndex: EndnoteIndex.from([endnote]) });
    expect(hoverEndnote(graph, 1)).toBe(endnote);
  });

  it("returns undefined for unknown endnoteId", () => {
    const graph = makeGraph({ endnoteIndex: EndnoteIndex.from([endnote]) });
    expect(hoverEndnote(graph, 99)).toBeUndefined();
  });
});
