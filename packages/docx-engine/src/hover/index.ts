import type { DocumentGraph, StyleInfo, CommentInfo, FootnoteInfo, EndnoteInfo } from "../types.js";

// ─── StyleHoverResult ─────────────────────────────────────────────────────────

/**
 * Hover information for a style reference.
 * Includes the style itself and its full inheritance chain (leaf → root).
 */
export interface StyleHoverResult {
  /** The directly referenced style. */
  style: StyleInfo;
  /** Full basedOn chain from the style up to the root (first element = `style`). */
  chain: StyleInfo[];
}

// ─── hoverStyle ───────────────────────────────────────────────────────────────

/**
 * Returns hover information for a style `styleId`, including its full
 * `basedOn` inheritance chain.
 *
 * Returns `undefined` when `styleId` is not in the `StyleIndex`.
 */
export function hoverStyle(
  graph: DocumentGraph,
  styleId: string,
): StyleHoverResult | undefined {
  const style = graph.styleIndex.byId.get(styleId);
  if (style === undefined) return undefined;
  return { style, chain: graph.styleIndex.resolveChain(styleId) };
}

// ─── hoverComment ─────────────────────────────────────────────────────────────

/**
 * Returns the {@link CommentInfo} for the given `commentId`, or `undefined`
 * when not found.
 */
export function hoverComment(
  graph: DocumentGraph,
  commentId: number,
): CommentInfo | undefined {
  return graph.commentIndex.byId.get(commentId);
}

// ─── hoverFootnote ────────────────────────────────────────────────────────────

/**
 * Returns the {@link FootnoteInfo} for the given `footnoteId`, or `undefined`
 * when not found.
 */
export function hoverFootnote(
  graph: DocumentGraph,
  footnoteId: number,
): FootnoteInfo | undefined {
  return graph.footnoteIndex.byId.get(footnoteId);
}

// ─── hoverEndnote ─────────────────────────────────────────────────────────────

/**
 * Returns the {@link EndnoteInfo} for the given `endnoteId`, or `undefined`
 * when not found.
 */
export function hoverEndnote(
  graph: DocumentGraph,
  endnoteId: number,
): EndnoteInfo | undefined {
  return graph.endnoteIndex.byId.get(endnoteId);
}
