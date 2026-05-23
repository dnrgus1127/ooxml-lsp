import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { DrawingIndex, DrawingRef } from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const REL_TYPE_DRAWING = "/drawing";

// ─── Decode helper ────────────────────────────────────────────────────────────

function decodeXml(data: Uint8Array): string {
  const CHUNK = 8192;
  let result = "";
  for (let i = 0; i < data.length; i += CHUNK) {
    result += String.fromCharCode(
      ...data.subarray(i, Math.min(i + CHUNK, data.length)),
    );
  }
  return result;
}

// ─── buildDrawingIndex ────────────────────────────────────────────────────────

/**
 * Scans the given slide part paths for `.../drawing` relationships and builds a
 * {@link DrawingIndex} mapping drawing part paths → {@link DrawingRef}.
 *
 * For each drawing part, counts `<xdr:sp>` shapes (local name `"sp"` from any
 * namespace) to populate {@link DrawingRef.hostedShapes}.
 *
 * @param pkg        The loaded OOXML package.
 * @param slidePaths Resolved part paths of all slides to scan.
 */
export function buildDrawingIndex(
  pkg: OoxmlPackage,
  slidePaths: string[],
): DrawingIndex {
  const index: DrawingIndex = new Map();

  for (const slidePartPath of slidePaths) {
    const slideRels = pkg.relationships.getBySource(slidePartPath);
    for (const rel of slideRels) {
      if (!rel.type.endsWith(REL_TYPE_DRAWING)) continue;
      const drawingPartPath = rel.resolvedTarget;

      const drawingPart = pkg.parts.get(drawingPartPath);
      if (drawingPart === undefined) continue;

      const hostedShapes = countShapes(decodeXml(drawingPart.data));

      const ref: DrawingRef = {
        partPath: drawingPartPath,
        sourceSlide: slidePartPath,
        hostedShapes,
      };
      index.set(drawingPartPath, ref);
    }
  }

  return index;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Counts elements with local name `"sp"` anywhere in the drawing XML.
 * Works regardless of namespace prefix (xdr:sp, p:sp, etc.) since
 * @xml-tools/ast stores local names without prefix in `el.name`.
 */
function countShapes(xml: string): number {
  const { ast } = parseXml(xml);
  let count = 0;
  walkElements(ast, (el) => {
    if (el.name === "sp") count++;
  });
  return count;
}
