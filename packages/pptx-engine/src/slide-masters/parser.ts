import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { XmlElement } from "@ooxml-tools/ooxml-core";
import type { PlaceholderInfo } from "../types.js";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseSlideMasterResult {
  placeholders: PlaceholderInfo[];
}

// ─── parseSlideMaster ─────────────────────────────────────────────────────────

/**
 * Parses a slideMaster XML string (`ppt/slideMasters/slideMasterN.xml`) and
 * extracts placeholder definitions from `<p:ph>` elements.
 *
 * @param xml Raw XML text of a slideMaster part.
 */
export function parseSlideMaster(xml: string): ParseSlideMasterResult {
  const placeholders: PlaceholderInfo[] = [];

  const { ast } = parseXml(xml);

  walkElements(ast, (el) => {
    if (el.name === null) return;

    // el.name is the local name without namespace prefix (e.g. "ph" not "p:ph")
    if (el.name === "ph") {
      const type = getAttr(el, "type");
      const idxStr = getAttr(el, "idx");
      const ph: PlaceholderInfo = { source: "master" };
      if (type !== undefined) ph.type = type;
      if (idxStr !== undefined) ph.idx = parseInt(idxStr, 10);
      placeholders.push(ph);
    }
  });

  return { placeholders };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
