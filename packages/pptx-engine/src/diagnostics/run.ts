import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { PresentationGraph } from "../types.js";
import type { InheritanceResolver } from "../inheritance/resolver.js";
import { missingInheritanceLinks } from "./rules.js";

// ─── runPptxDiagnostics ───────────────────────────────────────────────────────

/**
 * Runs all pptx semantic diagnostic rules against a fully-assembled
 * {@link PresentationGraph} and returns the combined list of {@link Diagnostic}s.
 *
 * Rules executed:
 *  1. `missingInheritanceLinks` – broken slide→layout→master→theme chain links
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

  return diags;
}
