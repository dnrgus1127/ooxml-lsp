import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { MissingLink, ResolvedChain, InheritanceResolver } from "../inheritance/resolver.js";
import type {
  PresentationGraph,
  PlaceholderInfo,
  SlideInfo,
  ThemeInfo,
} from "../types.js";
import { PPTX_DIAG_CODES } from "./codes.js";

// ─── Standard theme color keys required by OOXML ─────────────────────────────

const REQUIRED_THEME_KEYS: readonly string[] = [
  "dk1", "lt1", "dk2", "lt2",
  "accent1", "accent2", "accent3", "accent4", "accent5", "accent6",
  "hlink", "folHlink",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SOURCE = "pptx-engine";

function diag(
  code: string,
  message: string,
  partPath?: string,
): Diagnostic {
  return {
    severity: DiagnosticSeverity.error,
    code,
    message,
    source: SOURCE,
    ...(partPath !== undefined && { partPath }),
  };
}

// ─── Rule: missingInheritanceLinks ────────────────────────────────────────────

/**
 * Emits diagnostics for each broken link in a slide's inheritance chain.
 *
 * - PPTX001 when the layout part is missing
 * - PPTX002 when the slide master part is missing
 * - PPTX003 when the theme part is missing
 *
 * @param slidePartPath  Part path of the slide being checked.
 * @param chain          Resolved chain from {@link InheritanceResolver}.
 */
export function missingInheritanceLinks(
  slidePartPath: string,
  chain: ResolvedChain,
): Diagnostic[] {
  return chain.missingLinks.map((link: MissingLink) => {
    switch (link.step) {
      case "layout":
        return diag(
          PPTX_DIAG_CODES.LAYOUT_MISSING,
          `Slide "${slidePartPath}" references layout "${link.partPath}" which is missing from the package`,
          slidePartPath,
        );
      case "master":
        return diag(
          PPTX_DIAG_CODES.MASTER_MISSING,
          `Layout for slide "${slidePartPath}" references master "${link.partPath}" which is missing from the package`,
          slidePartPath,
        );
      case "theme":
        return diag(
          PPTX_DIAG_CODES.THEME_MISSING,
          `Master for slide "${slidePartPath}" references theme "${link.partPath}" which is missing from the package`,
          slidePartPath,
        );
    }
  });
}

// ─── Rule: sldIdLstMismatch ───────────────────────────────────────────────────

/**
 * Emits PPTX004 for every slide listed in `sldIdLst` that has no corresponding
 * {@link SlideInfo} entry in the graph (i.e. the part could not be loaded).
 */
export function sldIdLstMismatch(graph: PresentationGraph): Diagnostic[] {
  return graph.presentationPart.slideOrder
    .filter((path) => !graph.slides.has(path))
    .map((path) =>
      diag(
        PPTX_DIAG_CODES.SLD_ID_LST_MISMATCH,
        `Slide "${path}" is listed in sldIdLst but its part is missing from the package`,
        "ppt/presentation.xml",
      ),
    );
}

// ─── Rule: duplicatePlaceholderIdx ────────────────────────────────────────────

/**
 * Emits PPTX005 for every slide that contains two or more placeholders sharing
 * the same `idx` value.
 */
export function duplicatePlaceholderIdx(
  slides: Map<string, SlideInfo>,
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  for (const [partPath, slide] of slides) {
    const seen = new Map<number, number>();
    for (const ph of slide.placeholders) {
      const idx = ph.idx ?? 0;
      seen.set(idx, (seen.get(idx) ?? 0) + 1);
    }
    for (const [idx, count] of seen) {
      if (count > 1) {
        diags.push(
          diag(
            PPTX_DIAG_CODES.DUPLICATE_PLACEHOLDER_IDX,
            `Slide "${partPath}" has ${count} placeholders with idx=${idx}`,
            partPath,
          ),
        );
      }
    }
  }
  return diags;
}

// ─── Rule: themeColorMissing ──────────────────────────────────────────────────

/**
 * Emits PPTX006 for every required color key absent from a theme's `clrScheme`.
 *
 * Required keys: dk1, lt1, dk2, lt2, accent1–6, hlink, folHlink.
 */
export function themeColorMissing(
  themes: Map<string, ThemeInfo>,
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  for (const [partPath, theme] of themes) {
    for (const key of REQUIRED_THEME_KEYS) {
      if (!theme.clrScheme.has(key)) {
        diags.push(
          diag(
            PPTX_DIAG_CODES.THEME_COLOR_MISSING,
            `Theme "${partPath}" is missing required color scheme entry "${key}"`,
            partPath,
          ),
        );
      }
    }
  }
  return diags;
}

// ─── Rule: drawingChartRelMissing ─────────────────────────────────────────────

const REL_TYPE_DRAWING = "/drawing";
const REL_TYPE_CHART = "/chart";

/**
 * Emits PPTX007 for every `/drawing` or `/chart` relationship from a slide
 * whose resolved target part is absent from the indexed drawings/charts maps.
 *
 * This detects orphaned relationship entries whose target file was not loaded.
 */
export function drawingChartRelMissing(graph: PresentationGraph): Diagnostic[] {
  const diags: Diagnostic[] = [];
  for (const slidePartPath of graph.slides.keys()) {
    const rels = graph.relationships.getBySource(slidePartPath);
    for (const rel of rels) {
      if (rel.type.endsWith(REL_TYPE_DRAWING)) {
        if (!graph.drawings.has(rel.resolvedTarget)) {
          diags.push(
            diag(
              PPTX_DIAG_CODES.DRAWING_CHART_REL_MISSING,
              `Slide "${slidePartPath}" references drawing "${rel.resolvedTarget}" which is missing from the package`,
              slidePartPath,
            ),
          );
        }
      } else if (rel.type.endsWith(REL_TYPE_CHART)) {
        if (!graph.charts.has(rel.resolvedTarget)) {
          diags.push(
            diag(
              PPTX_DIAG_CODES.DRAWING_CHART_REL_MISSING,
              `Slide "${slidePartPath}" references chart "${rel.resolvedTarget}" which is missing from the package`,
              slidePartPath,
            ),
          );
        }
      }
    }
  }
  return diags;
}

// ─── Rule: placeholderTypeMismatch ────────────────────────────────────────────

/**
 * Emits PPTX008 for every typed (non-body) slide placeholder that cannot be
 * matched by any placeholder in the slide's layout or master.
 *
 * A missing match indicates the slide declares a structural element (e.g. a
 * title) that the layout does not expect, which is a common structural error.
 */
export function placeholderTypeMismatch(
  slides: Map<string, SlideInfo>,
  resolver: InheritanceResolver,
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  for (const [partPath, slide] of slides) {
    for (const ph of slide.placeholders) {
      if (ph.type === undefined) continue; // skip idx-only placeholders
      const matched = resolver.matchPlaceholder(partPath, ph);
      if (matched.layout === undefined && matched.master === undefined) {
        diags.push(
          diag(
            PPTX_DIAG_CODES.PLACEHOLDER_TYPE_MISMATCH,
            `Slide "${partPath}" has placeholder type "${ph.type}" (idx=${ph.idx ?? 0}) not matched in layout or master`,
            partPath,
          ),
        );
      }
    }
  }
  return diags;
}
