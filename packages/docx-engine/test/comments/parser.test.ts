import { describe, expect, it } from "vitest";
import { parseComments } from "../../src/comments/parser.js";

// ─── Fixture XML ─────────────────────────────────────────────────────────────

const COMMENTS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:comment w:id="1" w:author="Alice" w:date="2024-01-01T00:00:00Z" w:initials="A">
    <w:p><w:r><w:t>First comment</w:t></w:r></w:p>
  </w:comment>
  <w:comment w:id="2" w:author="Bob">
    <w:p><w:r><w:t>Second </w:t></w:r><w:r><w:t>comment</w:t></w:r></w:p>
  </w:comment>
</w:comments>`;

const EMPTY_COMMENTS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>`;

// ─── Extraction ───────────────────────────────────────────────────────────────

describe("parseComments – extraction", () => {
  it("extracts all comments", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments).toHaveLength(2);
  });

  it("extracts commentId", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments[0]?.commentId).toBe(1);
    expect(comments[1]?.commentId).toBe(2);
  });

  it("extracts author", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments[0]?.author).toBe("Alice");
    expect(comments[1]?.author).toBe("Bob");
  });

  it("extracts date", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments[0]?.date).toBe("2024-01-01T00:00:00Z");
  });

  it("date is undefined when absent", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments[1]?.date).toBeUndefined();
  });

  it("extracts initials", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments[0]?.initials).toBe("A");
  });

  it("extracts concatenated text content", () => {
    const { comments } = parseComments(COMMENTS_XML);
    expect(comments[0]?.textContent).toBe("First comment");
    expect(comments[1]?.textContent).toBe("Second comment");
  });

  it("sets partPath on each comment", () => {
    const { comments } = parseComments(COMMENTS_XML, "word/comments.xml");
    expect(comments.every((c) => c.partPath === "word/comments.xml")).toBe(true);
  });

  it("returns empty array for empty comments.xml", () => {
    const { comments } = parseComments(EMPTY_COMMENTS_XML);
    expect(comments).toHaveLength(0);
  });
});

// ─── Diagnostics ─────────────────────────────────────────────────────────────

describe("parseComments – diagnostics", () => {
  it("returns no diagnostics for valid XML", () => {
    const { diagnostics } = parseComments(COMMENTS_XML);
    expect(diagnostics).toHaveLength(0);
  });

  it("returns MALFORMED_XML diagnostic on bad XML", () => {
    const { diagnostics } = parseComments("<unclosed");
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.code).toBe("OXML007");
  });
});
