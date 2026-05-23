import type { PresentationGraph } from "../types.js";
import type { InheritanceResolver } from "../inheritance/resolver.js";
import { resolveSlideThemeColor } from "../theme/colors.js";

// ─── SlideHoverInfo ───────────────────────────────────────────────────────────

/** Metadata about a slide for hover display. */
export interface SlideHoverInfo {
  /** Zero-based position of this slide in the presentation order. */
  slideIndex: number;
  /** Total number of slides in the presentation. */
  slideCount: number;
}

// ─── hoverThemeColor ─────────────────────────────────────────────────────────

/**
 * Resolves a theme color key for the given slide context, including alias
 * normalisation (bg1 → lt1, tx1 → dk1, etc.).
 *
 * @param graph         Assembled presentation graph.
 * @param resolver      The inheritance resolver for the graph.
 * @param slidePartPath Part path of the slide.
 * @param colorKey      Canonical or alias theme color key.
 * @returns             Hex color string (e.g. `"#4472C4"`) or `undefined`.
 */
export function hoverThemeColor(
  _graph: PresentationGraph,
  resolver: InheritanceResolver,
  slidePartPath: string,
  colorKey: string,
): string | undefined {
  return resolveSlideThemeColor(resolver, slidePartPath, colorKey);
}

// ─── hoverSlideInfo ───────────────────────────────────────────────────────────

/**
 * Returns basic slide metadata for hover display.
 *
 * @param graph         Assembled presentation graph.
 * @param slidePartPath Part path of the slide.
 * @returns             {@link SlideHoverInfo} or `undefined` when not found.
 */
export function hoverSlideInfo(
  graph: PresentationGraph,
  slidePartPath: string,
): SlideHoverInfo | undefined {
  const order = graph.presentationPart.slideOrder;
  const slideIndex = order.indexOf(slidePartPath);
  if (slideIndex === -1) return undefined;
  return { slideIndex, slideCount: order.length };
}
