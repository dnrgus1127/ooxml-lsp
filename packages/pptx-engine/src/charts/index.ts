import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { ChartIndex, ChartRef } from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const REL_TYPE_CHART = "/chart";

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

// ─── buildChartIndex ──────────────────────────────────────────────────────────

/**
 * Scans the given source part paths for `.../chart` relationships and builds a
 * {@link ChartIndex} mapping chart part paths → {@link ChartRef}.
 *
 * Sources can be slide parts or drawing parts — any part that may reference
 * a chart. For each chart part, counts `<c:ser>` series and collects
 * `<c:f>` formula strings as external range references.
 *
 * @param pkg         The loaded OOXML package.
 * @param sourcePaths Resolved part paths to scan for chart relationships
 *                    (typically slide paths plus drawing paths).
 */
export function buildChartIndex(
  pkg: OoxmlPackage,
  sourcePaths: string[],
): ChartIndex {
  const index: ChartIndex = new Map();

  for (const sourcePath of sourcePaths) {
    const sourceRels = pkg.relationships.getBySource(sourcePath);
    for (const rel of sourceRels) {
      if (!rel.type.endsWith(REL_TYPE_CHART)) continue;
      const chartPartPath = rel.resolvedTarget;
      if (index.has(chartPartPath)) continue; // already indexed

      const chartPart = pkg.parts.get(chartPartPath);
      if (chartPart === undefined) continue;

      const { seriesCount, rangeRefs } = parseChartInfo(
        decodeXml(chartPart.data),
      );

      const ref: ChartRef = {
        partPath: chartPartPath,
        sourceDrawing: sourcePath,
      };
      if (seriesCount > 0) ref.seriesCount = seriesCount;
      if (rangeRefs.length > 0) ref.rangeRefs = rangeRefs;
      index.set(chartPartPath, ref);
    }
  }

  return index;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

interface ChartInfo {
  seriesCount: number;
  rangeRefs: string[];
}

/**
 * Parses a chart XML string and extracts:
 * - Number of series (`<c:ser>` elements, local name `"ser"`)
 * - External range references from `<c:f>` text content (local name `"f"`)
 */
function parseChartInfo(xml: string): ChartInfo {
  const { ast } = parseXml(xml);
  let seriesCount = 0;
  const rangeRefs: string[] = [];

  walkElements(ast, (el) => {
    if (el.name === "ser") {
      seriesCount++;
      return;
    }
    if (el.name === "f") {
      const text = el.textContents
        .map((t) => (t.text !== null ? t.text : ""))
        .join("")
        .trim();
      if (text.length > 0) rangeRefs.push(text);
    }
  });

  return { seriesCount, rangeRefs };
}
