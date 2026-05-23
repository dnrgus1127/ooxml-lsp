import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { PresentationGraph } from "../types.js";
import type { InheritanceResolver } from "../inheritance/resolver.js";
import {
  missingInheritanceLinks,
  sldIdLstMismatch,
  duplicatePlaceholderIdx,
  themeColorMissing,
  drawingChartRelMissing,
  placeholderTypeMismatch,
} from "./rules.js";

// ─── runPptxDiagnostics ───────────────────────────────────────────────────────

/**
 * Runs all pptx semantic diagnostic rules against a fully-assembled
 * {@link PresentationGraph} and returns the combined list of {@link Diagnostic}s.
 *
 * Rules executed:
 *  1. `missingInheritanceLinks`   – broken slide→layout→master→theme chain links
 *  2. `sldIdLstMismatch`          – slide in sldIdLst whose part is absent
 *  3. `duplicatePlaceholderIdx`   – duplicate placeholder idx within a slide
 *  4. `themeColorMissing`         – theme missing required clrScheme entries
 *  5. `drawingChartRelMissing`    – drawing/chart rel target absent from package
 *  6. `placeholderTypeMismatch`   – typed placeholder unmatched in layout/master
 */
export function runPptxDiagnostics(
  graph: PresentationGraph,
  resolver: InheritanceResolver,
): Diagnostic[] {
  const diags: Diagnostic[] = [];

  for (const slidePartPath of graph.slides.keys()) {
    const chain = resolver.resolveSlideChain(slidePartPath);
    if (chain === undefined) continue;
    diags.push(...missingInheritanceLinks(slidePartPath, chain));
  }

  diags.push(...sldIdLstMismatch(graph));
  diags.push(...duplicatePlaceholderIdx(graph.slides));
  diags.push(...themeColorMissing(graph.themes));
  diags.push(...drawingChartRelMissing(graph));
  diags.push(...placeholderTypeMismatch(graph.slides, resolver));

  return diags;
}
