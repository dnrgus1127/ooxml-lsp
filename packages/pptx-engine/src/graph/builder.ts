import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type {
  PresentationGraph,
  PresentationPartInfo,
  SlideInfo,
  SlideLayoutInfo,
  SlideMasterInfo,
  ThemeInfo,
} from "../types.js";
import { parsePresentation } from "../presentation/parser.js";
import type { ParsePresentationResult } from "../presentation/parser.js";
import { parseSlide } from "../slides/parser.js";
import { parseSlideLayout } from "../slide-layouts/parser.js";
import { parseSlideMaster } from "../slide-masters/parser.js";
import { parseTheme } from "../theme/parser.js";
import { buildDrawingIndex } from "../drawings/index.js";
import { buildChartIndex } from "../charts/index.js";

// ─── Decode helper ────────────────────────────────────────────────────────────

/**
 * Converts a Uint8Array of UTF-8 XML bytes to a JS string.
 * Uses chunked fromCharCode to avoid stack overflows on large parts.
 */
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

// ─── Relationship type suffix constants ───────────────────────────────────────

const REL_TYPE_SLIDE_LAYOUT = "/slideLayout";
const REL_TYPE_SLIDE_MASTER = "/slideMaster";
const REL_TYPE_THEME = "/theme";

// ─── buildPresentationGraph ───────────────────────────────────────────────────

/** Part path of presentation.xml within a PPTX package. */
const PRES_PART = "ppt/presentation.xml";

/**
 * Builds a full {@link PresentationGraph} from a loaded PPTX {@link OoxmlPackage}.
 *
 * Traversal order:
 * 1. Parse `presentation.xml` → resolve slide rIds to part paths
 * 2. Parse each slide → resolve layout relationship
 * 3. Parse each layout → resolve master relationship
 * 4. Parse each master → resolve theme relationship
 * 5. Parse each theme
 *
 * Parts missing from the package are silently skipped (the corresponding
 * Map entry is absent — {@link InheritanceResolver} reports them as missing links).
 */
export function buildPresentationGraph(pkg: OoxmlPackage): PresentationGraph {
  const { parts, relationships } = pkg;

  // ── 1. Presentation ───────────────────────────────────────────────────────
  const presPart = parts.get(PRES_PART);
  let presResult: ParsePresentationResult;
  if (presPart !== undefined) {
    presResult = parsePresentation(decodeXml(presPart.data));
  } else {
    presResult = { slideOrder: [] };
  }

  // Resolve slide rIds → part paths, track rId per slide path
  const slidePartPaths: string[] = [];
  const slideRIdMap = new Map<string, string>(); // partPath → rId
  for (const rId of presResult.slideOrder) {
    const r = relationships.resolve(PRES_PART, rId);
    if (r !== undefined) {
      slidePartPaths.push(r.resolvedTarget);
      slideRIdMap.set(r.resolvedTarget, rId);
    }
  }

  const slideSize = presResult.slideSize;
  const presentationPart: PresentationPartInfo = {
    partPath: PRES_PART,
    slideOrder: slidePartPaths,
    ...(slideSize !== undefined && { slideSize }),
  };

  // ── 2–5. Slides → Layouts → Masters → Themes ─────────────────────────────
  const slides = new Map<string, SlideInfo>();
  const slideLayouts = new Map<string, SlideLayoutInfo>();
  const slideMasters = new Map<string, SlideMasterInfo>();
  const themes = new Map<string, ThemeInfo>();

  for (const slidePartPath of slidePartPaths) {
    if (slides.has(slidePartPath)) continue;

    // Parse slide
    const slidePart = parts.get(slidePartPath);
    if (slidePart === undefined) continue;
    const slideResult = parseSlide(decodeXml(slidePart.data));

    // Resolve layout via slide relationships
    const slideRels = relationships.getBySource(slidePartPath);
    const layoutRel = slideRels.find((r) =>
      r.type.endsWith(REL_TYPE_SLIDE_LAYOUT),
    );
    const layoutPartPath = layoutRel?.resolvedTarget ?? "";

    const rId = slideRIdMap.get(slidePartPath) ?? "";

    slides.set(slidePartPath, {
      partPath: slidePartPath,
      relationshipId: rId,
      layoutPartPath,
      placeholders: slideResult.placeholders,
      shapes: slideResult.shapes,
    });

    // ── 3. Parse layout ───────────────────────────────────────────────────
    if (layoutPartPath !== "" && !slideLayouts.has(layoutPartPath)) {
      const layoutPart = parts.get(layoutPartPath);
      if (layoutPart !== undefined) {
        const layoutResult = parseSlideLayout(decodeXml(layoutPart.data));
        const layoutRels = relationships.getBySource(layoutPartPath);
        const masterRel = layoutRels.find((r) =>
          r.type.endsWith(REL_TYPE_SLIDE_MASTER),
        );
        const masterPartPath = masterRel?.resolvedTarget ?? "";

        const layoutInfo: SlideLayoutInfo = {
          partPath: layoutPartPath,
          masterPartPath,
          placeholders: layoutResult.placeholders,
        };
        if (layoutResult.type !== undefined) layoutInfo.type = layoutResult.type;
        slideLayouts.set(layoutPartPath, layoutInfo);

        // ── 4. Parse master ─────────────────────────────────────────────
        if (masterPartPath !== "" && !slideMasters.has(masterPartPath)) {
          const masterPart = parts.get(masterPartPath);
          if (masterPart !== undefined) {
            const masterResult = parseSlideMaster(decodeXml(masterPart.data));
            const masterRels = relationships.getBySource(masterPartPath);
            const themeRel = masterRels.find((r) =>
              r.type.endsWith(REL_TYPE_THEME),
            );
            const themePartPath = themeRel?.resolvedTarget ?? "";

            slideMasters.set(masterPartPath, {
              partPath: masterPartPath,
              themePartPath,
              placeholders: masterResult.placeholders,
            });

            // ── 5. Parse theme ───────────────────────────────────────────
            if (themePartPath !== "" && !themes.has(themePartPath)) {
              const themePart = parts.get(themePartPath);
              if (themePart !== undefined) {
                const themeResult = parseTheme(decodeXml(themePart.data));
                themes.set(themePartPath, {
                  partPath: themePartPath,
                  clrScheme: themeResult.clrScheme,
                  fontScheme: themeResult.fontScheme,
                });
              }
            }
          }
        }
      }
    }
  }

  const drawings = buildDrawingIndex(pkg, slidePartPaths);
  const charts = buildChartIndex(pkg, [
    ...slidePartPaths,
    ...[...drawings.keys()],
  ]);

  return {
    presentationPart,
    slides,
    slideLayouts,
    slideMasters,
    themes,
    drawings,
    charts,
    relationships,
  };
}
