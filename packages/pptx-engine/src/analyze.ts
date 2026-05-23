import type { Diagnostic, OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { PresentationGraph } from "./types.js";
import { buildPresentationGraph } from "./graph/builder.js";
import { InheritanceResolver } from "./inheritance/resolver.js";
import { runPptxDiagnostics } from "./diagnostics/run.js";

// ─── analyzePptx ──────────────────────────────────────────────────────────────

/**
 * Assembles a {@link PresentationGraph} from a loaded {@link OoxmlPackage}
 * and runs all pptx semantic diagnostics against it.
 *
 * Steps:
 *  1. Build the {@link PresentationGraph} (slides, layouts, masters, themes,
 *     drawings, charts).
 *  2. Construct an {@link InheritanceResolver} for the graph.
 *  3. Run {@link runPptxDiagnostics}.
 */
export function analyzePptx(
  pkg: OoxmlPackage,
): { graph: PresentationGraph; diagnostics: Diagnostic[] } {
  const graph = buildPresentationGraph(pkg);
  const resolver = new InheritanceResolver(graph);
  const diagnostics = runPptxDiagnostics(graph, resolver);
  return { graph, diagnostics };
}
