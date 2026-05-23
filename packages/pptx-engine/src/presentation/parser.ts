import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { XmlElement } from "@ooxml-tools/ooxml-core";
import type { TextStyleSnapshot } from "../types.js";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParsePresentationResult {
  /** Ordered slide relationship IDs from p:sldIdLst */
  slideOrder: string[];
  slideSize?: { cx: number; cy: number };
  defaultTextStyle?: TextStyleSnapshot;
}

// ─── parsePresentation ───────────────────────────────────────────────────────

/**
 * Parses a `presentation.xml` XML string and extracts:
 * - Ordered list of slide rIds from `<p:sldIdLst>`
 * - Slide canvas dimensions from `<p:sldSz>`
 *
 * @param xml Raw XML text of `ppt/presentation.xml`.
 */
export function parsePresentation(xml: string): ParsePresentationResult {
  const slideOrder: string[] = [];
  let slideSize: { cx: number; cy: number } | undefined;

  const { ast } = parseXml(xml);

  walkElements(ast, (el) => {
    if (el.name === null) return;

    // el.name is the local name without namespace prefix (e.g. "sldId" not "p:sldId")
    if (el.name === "sldId") {
      const rId = getAttr(el, "r:id");
      if (rId !== undefined) slideOrder.push(rId);
      return;
    }

    if (el.name === "sldSz") {
      const cxStr = getAttr(el, "cx");
      const cyStr = getAttr(el, "cy");
      if (cxStr !== undefined && cyStr !== undefined) {
        const cx = parseInt(cxStr, 10);
        const cy = parseInt(cyStr, 10);
        if (!isNaN(cx) && !isNaN(cy)) {
          slideSize = { cx, cy };
        }
      }
    }
  });

  const result: ParsePresentationResult = { slideOrder };
  if (slideSize !== undefined) result.slideSize = slideSize;
  return result;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
