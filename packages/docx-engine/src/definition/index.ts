import type { DocumentGraph } from "../types.js";

// ─── PartDefinition ───────────────────────────────────────────────────────────

/** A "go to definition" result pointing at a specific OPC part. */
export interface PartDefinition {
  /** Part path of the target file within the package. */
  partPath: string;
}

// ─── definitionOfStyle ────────────────────────────────────────────────────────

/**
 * Returns a {@link PartDefinition} pointing to `word/styles.xml` for the
 * given `styleId`, or `undefined` when the style is not in the index.
 */
export function definitionOfStyle(
  graph: DocumentGraph,
  styleId: string,
): PartDefinition | undefined {
  if (!graph.styleIndex.byId.has(styleId)) return undefined;
  return { partPath: "word/styles.xml" };
}

// ─── definitionOfComment ──────────────────────────────────────────────────────

/**
 * Returns a {@link PartDefinition} pointing to `word/comments.xml` for the
 * given `commentId`, or `undefined` when not found.
 */
export function definitionOfComment(
  graph: DocumentGraph,
  commentId: number,
): PartDefinition | undefined {
  if (!graph.commentIndex.byId.has(commentId)) return undefined;
  return { partPath: "word/comments.xml" };
}

// ─── definitionOfFootnote ─────────────────────────────────────────────────────

/**
 * Returns a {@link PartDefinition} pointing to `word/footnotes.xml` for the
 * given `footnoteId`, or `undefined` when not found.
 */
export function definitionOfFootnote(
  graph: DocumentGraph,
  footnoteId: number,
): PartDefinition | undefined {
  if (!graph.footnoteIndex.byId.has(footnoteId)) return undefined;
  return { partPath: "word/footnotes.xml" };
}

// ─── definitionOfEndnote ──────────────────────────────────────────────────────

/**
 * Returns a {@link PartDefinition} pointing to `word/endnotes.xml` for the
 * given `endnoteId`, or `undefined` when not found.
 */
export function definitionOfEndnote(
  graph: DocumentGraph,
  endnoteId: number,
): PartDefinition | undefined {
  if (!graph.endnoteIndex.byId.has(endnoteId)) return undefined;
  return { partPath: "word/endnotes.xml" };
}
