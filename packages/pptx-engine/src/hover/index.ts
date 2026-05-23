import type { PresentationGraph, PlaceholderInfo } from "../types.js";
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

// ─── hoverSlideChain ──────────────────────────────────────────────────────────

/**
 * Returns a human-readable summary of the slide's full inheritance chain,
 * e.g. `"slide1.xml → slideLayout1.xml → slideMaster1.xml → theme1.xml"`.
 *
 * @param graph         Assembled presentation graph.
 * @param resolver      The inheritance resolver for the graph.
 * @param slidePartPath Part path of the slide.
 * @returns             Chain summary string, or `undefined` when slide not found.
 */
export function hoverSlideChain(
  _graph: PresentationGraph,
  resolver: InheritanceResolver,
  slidePartPath: string,
): string | undefined {
  const chain = resolver.resolveSlideChain(slidePartPath);
  if (chain === undefined) return undefined;

  const parts: string[] = [basename(slidePartPath)];
  if (chain.layout !== undefined) parts.push(basename(chain.layout.partPath));
  if (chain.master !== undefined) parts.push(basename(chain.master.partPath));
  if (chain.theme !== undefined) parts.push(basename(chain.theme.partPath));
  return parts.join(" → ");
}

// ─── hoverPlaceholder ─────────────────────────────────────────────────────────

/**
 * Returns a human-readable summary of a placeholder and its inheritance context.
 *
 * @param graph         Assembled presentation graph.
 * @param resolver      The inheritance resolver for the graph.
 * @param slidePartPath Part path of the slide.
 * @param ph            The slide-level placeholder.
 * @returns             Description string.
 */
export function hoverPlaceholder(
  _graph: PresentationGraph,
  resolver: InheritanceResolver,
  slidePartPath: string,
  ph: PlaceholderInfo,
): string {
  const type = ph.type ?? "body";
  const idx = ph.idx ?? 0;
  const matched = resolver.matchPlaceholder(slidePartPath, ph);

  const parts: string[] = [`Placeholder type="${type}" idx=${idx}`];
  if (matched.layout !== undefined) {
    parts.push(`layout: type="${matched.layout.type ?? "body"}" idx=${matched.layout.idx ?? 0}`);
  } else {
    parts.push("layout: (no match)");
  }
  if (matched.master !== undefined) {
    parts.push(`master: type="${matched.master.type ?? "body"}" idx=${matched.master.idx ?? 0}`);
  } else {
    parts.push("master: (no match)");
  }
  return parts.join(", ");
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function basename(partPath: string): string {
  return partPath.split("/").pop() ?? partPath;
}
