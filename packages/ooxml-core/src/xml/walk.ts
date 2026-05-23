import type { XmlDocument, XmlElement } from "./parse.js";

// ─── Visitor type ─────────────────────────────────────────────────────────────

/**
 * Called for each XMLElement during traversal.
 * Return "skip" to prevent descending into the element's children.
 */
export type WalkVisitor = (
  el: XmlElement,
  parent?: XmlElement,
) => void | "skip";

// ─── Internal recursive walker ────────────────────────────────────────────────

function walkElement(
  el: XmlElement,
  parent: XmlElement | undefined,
  visitor: WalkVisitor,
): void {
  const result = visitor(el, parent);
  if (result === "skip") return;
  for (const child of el.subElements) {
    walkElement(child, el, visitor);
  }
}

// ─── walkElements ─────────────────────────────────────────────────────────────

/**
 * Depth-first traversal of all XMLElement nodes in an XMLDocument AST.
 * The root element is visited first, then children recursively.
 * No-ops on documents with no root element (empty / fully invalid input).
 */
export function walkElements(ast: XmlDocument, visitor: WalkVisitor): void {
  if (ast.rootElement === null) return;
  walkElement(ast.rootElement, undefined, visitor);
}
