import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { XmlElement } from "@ooxml-tools/ooxml-core";
import type { PlaceholderInfo, ShapeRef } from "../types.js";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseSlideResult {
  placeholders: PlaceholderInfo[];
  shapes: ShapeRef[];
}

// ─── parseSlide ───────────────────────────────────────────────────────────────

/**
 * Parses a slide XML string (`ppt/slides/slideN.xml`) and extracts:
 * - Placeholder definitions (`<p:ph>` elements within `<p:nvPr>`)
 * - Shape references (`<p:sp>` shape frame + id/name from `<p:cNvPr>`)
 *
 * @param xml Raw XML text of a slide part.
 */
export function parseSlide(xml: string): ParseSlideResult {
  const placeholders: PlaceholderInfo[] = [];
  const shapes: ShapeRef[] = [];

  const { ast } = parseXml(xml);

  // Track when we are inside a p:sp so cNvPr can be attributed to the shape.
  let inSp = false;
  let pendingShape: ShapeRef | null = null;

  walkElements(ast, (el) => {
    if (el.name === null) return;

    // el.name is the local name without namespace prefix (e.g. "sp" not "p:sp")
    switch (el.name) {
      case "sp": {
        inSp = true;
        pendingShape = {};
        break;
      }

      case "cNvPr": {
        if (inSp && pendingShape !== null) {
          const idStr = getAttr(el, "id");
          const nm = getAttr(el, "name");
          if (idStr !== undefined) pendingShape.id = parseInt(idStr, 10);
          if (nm !== undefined) pendingShape.name = nm;
          shapes.push({ ...pendingShape });
          // Keep inSp=true so we can still grab ph for this shape
        }
        break;
      }

      case "ph": {
        const type = getAttr(el, "type");
        const idxStr = getAttr(el, "idx");
        const ph: PlaceholderInfo = { source: "slide" };
        if (type !== undefined) ph.type = type;
        if (idxStr !== undefined) ph.idx = parseInt(idxStr, 10);
        placeholders.push(ph);
        // If we were building a shape and find a ph, this is a placeholder shape.
        // Reset inSp since we've completed this sp's relevant info.
        inSp = false;
        pendingShape = null;
        break;
      }

      default:
        break;
    }
  });

  return { placeholders, shapes };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
