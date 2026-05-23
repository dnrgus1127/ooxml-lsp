import type { PresentationGraph } from "../types.js";

// ─── PartDefinition ───────────────────────────────────────────────────────────

/** A "go to definition" result pointing at a specific part file. */
export interface PartDefinition {
  /** Part path of the target file within the package. */
  partPath: string;
}

// ─── definitionOfLayout ───────────────────────────────────────────────────────

/**
 * Returns the layout part that a slide references.
 *
 * @param graph         Assembled presentation graph.
 * @param slidePartPath Part path of the slide.
 * @returns             `{ partPath }` of the layout, or `undefined` when not found.
 */
export function definitionOfLayout(
  graph: PresentationGraph,
  slidePartPath: string,
): PartDefinition | undefined {
  const slide = graph.slides.get(slidePartPath);
  if (slide === undefined) return undefined;
  if (slide.layoutPartPath === "") return undefined;
  return { partPath: slide.layoutPartPath };
}

// ─── definitionOfMaster ───────────────────────────────────────────────────────

/**
 * Returns the slide master part that a layout references.
 *
 * @param graph           Assembled presentation graph.
 * @param layoutPartPath  Part path of the slide layout.
 * @returns               `{ partPath }` of the master, or `undefined` when not found.
 */
export function definitionOfMaster(
  graph: PresentationGraph,
  layoutPartPath: string,
): PartDefinition | undefined {
  const layout = graph.slideLayouts.get(layoutPartPath);
  if (layout === undefined) return undefined;
  if (layout.masterPartPath === "") return undefined;
  return { partPath: layout.masterPartPath };
}

// ─── definitionOfTheme ────────────────────────────────────────────────────────

/**
 * Returns the theme part that a slide master references.
 *
 * @param graph           Assembled presentation graph.
 * @param masterPartPath  Part path of the slide master.
 * @returns               `{ partPath }` of the theme, or `undefined` when not found.
 */
export function definitionOfTheme(
  graph: PresentationGraph,
  masterPartPath: string,
): PartDefinition | undefined {
  const master = graph.slideMasters.get(masterPartPath);
  if (master === undefined) return undefined;
  if (master.themePartPath === "") return undefined;
  return { partPath: master.themePartPath };
}
