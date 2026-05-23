import { describe, expect, it } from "vitest";
import {
  definitionOfComment,
  definitionOfEndnote,
  definitionOfFootnote,
  definitionOfStyle,
} from "../../src/definition/index.js";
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

// ─── definitionOfStyle ────────────────────────────────────────────────────────

describe("definitionOfStyle", () => {
  const normal: StyleInfo = {
    styleId: "Normal",
    type: "paragraph",
    name: "Normal",
    isDefault: true,
  };

  it("returns word/styles.xml for a known styleId", () => {
    const graph = makeGraph({ styleIndex: StyleIndex.from([normal]) });
    expect(definitionOfStyle(graph, "Normal")).toEqual({
      partPath: "word/styles.xml",
    });
  });

  it("returns undefined for unknown styleId", () => {
    const graph = makeGraph({ styleIndex: StyleIndex.from([]) });
    expect(definitionOfStyle(graph, "Ghost")).toBeUndefined();
  });
});

// ─── definitionOfComment ──────────────────────────────────────────────────────

describe("definitionOfComment", () => {
  const comment: CommentInfo = {
    commentId: 1,
    author: "Alice",
    textContent: "text",
    partPath: "word/comments.xml",
  };

  it("returns word/comments.xml for a known commentId", () => {
    const graph = makeGraph({ commentIndex: CommentIndex.from([comment]) });
    expect(definitionOfComment(graph, 1)).toEqual({
      partPath: "word/comments.xml",
    });
  });

  it("returns undefined for unknown commentId", () => {
    const graph = makeGraph({ commentIndex: CommentIndex.from([]) });
    expect(definitionOfComment(graph, 99)).toBeUndefined();
  });
});

// ─── definitionOfFootnote ─────────────────────────────────────────────────────

describe("definitionOfFootnote", () => {
  const footnote: FootnoteInfo = {
    footnoteId: 1,
    textContent: "text",
    partPath: "word/footnotes.xml",
  };

  it("returns word/footnotes.xml for a known footnoteId", () => {
    const graph = makeGraph({ footnoteIndex: FootnoteIndex.from([footnote]) });
    expect(definitionOfFootnote(graph, 1)).toEqual({
      partPath: "word/footnotes.xml",
    });
  });

  it("returns undefined for unknown footnoteId", () => {
    const graph = makeGraph({ footnoteIndex: FootnoteIndex.from([]) });
    expect(definitionOfFootnote(graph, 99)).toBeUndefined();
  });
});

// ─── definitionOfEndnote ──────────────────────────────────────────────────────

describe("definitionOfEndnote", () => {
  const endnote: EndnoteInfo = {
    endnoteId: 1,
    textContent: "text",
    partPath: "word/endnotes.xml",
  };

  it("returns word/endnotes.xml for a known endnoteId", () => {
    const graph = makeGraph({ endnoteIndex: EndnoteIndex.from([endnote]) });
    expect(definitionOfEndnote(graph, 1)).toEqual({
      partPath: "word/endnotes.xml",
    });
  });

  it("returns undefined for unknown endnoteId", () => {
    const graph = makeGraph({ endnoteIndex: EndnoteIndex.from([]) });
    expect(definitionOfEndnote(graph, 99)).toBeUndefined();
  });
});
