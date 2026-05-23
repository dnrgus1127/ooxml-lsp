import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { XmlElement } from "@ooxml-tools/ooxml-core";
import type { PlaceholderInfo } from "../types.js";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseSlideLayoutResult {
  /** Layout type from p:sldLayout@type (e.g. "title", "obj", "twoObj", "blank") */
  type?: string;
  placeholders: PlaceholderInfo[];
}

// ─── parseSlideLayout ─────────────────────────────────────────────────────────

/**
 * Parses a slideLayout XML string (`ppt/slideLayouts/slideLayoutN.xml`) and
 * extracts:
 * - The layout type from the root `<p:sldLayout type="...">` attribute
 * - Placeholder definitions from `<p:ph>` elements
 *
 * @param xml Raw XML text of a slideLayout part.
 */
export function parseSlideLayout(xml: string): ParseSlideLayoutResult {
  const placeholders: PlaceholderInfo[] = [];
  let layoutType: string | undefined;

  const { ast } = parseXml(xml);

  walkElements(ast, (el) => {
    if (el.name === null) return;

    // el.name is the local name without namespace prefix (e.g. "sldLayout" not "p:sldLayout")
    if (el.name === "sldLayout") {
      const t = getAttr(el, "type");
      if (t !== undefined) layoutType = t;
      return;
    }

    if (el.name === "ph") {
      const type = getAttr(el, "type");
      const idxStr = getAttr(el, "idx");
      const ph: PlaceholderInfo = { source: "layout" };
      if (type !== undefined) ph.type = type;
      if (idxStr !== undefined) ph.idx = parseInt(idxStr, 10);
      placeholders.push(ph);
    }
  });

  const result: ParseSlideLayoutResult = { placeholders };
  if (layoutType !== undefined) result.type = layoutType;
  return result;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
