import type { PresentationGraph } from "../types.js";

// ─── PartDefinition ───────────────────────────────────────────────────────────

/** A "go to definition" result pointing at a specific part file. */
export interface PartDefinition {
  /** Part path of the target file within the package. */
  partPath: string;
}

/** A "go to definition" result resolving a relationship Id to its target. */
export interface RelDefinition {
  /** Resolved part path of the relationship target. */
  targetPart: string;
}

// ─── definitionOfSlideLayout ─────────────────────────────────────────────────

/**
 * Returns the layout part that a slide references.
 *
 * @param graph         Assembled presentation graph.
 * @param slidePartPath Part path of the slide.
 * @returns             `{ partPath }` of the layout, or `undefined` when not found.
 */
export function definitionOfSlideLayout(
  graph: PresentationGraph,
  slidePartPath: string,
): PartDefinition | undefined {
  const slide = graph.slides.get(slidePartPath);
  if (slide === undefined) return undefined;
  if (slide.layoutPartPath === "") return undefined;
  return { partPath: slide.layoutPartPath };
}

// ─── definitionOfSlideMaster ─────────────────────────────────────────────────

/**
 * Returns the slide master part that a layout references.
 *
 * @param graph           Assembled presentation graph.
 * @param layoutPartPath  Part path of the slide layout.
 * @returns               `{ partPath }` of the master, or `undefined` when not found.
 */
export function definitionOfSlideMaster(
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

// ─── definitionOfThemeColorKey ───────────────────────────────────────────────

/**
 * Returns the theme part as the "definition" of a color key reference.
 * Used for go-to-definition on `<a:schemeClr val="accent1">` — navigates to
 * the theme XML where the color is defined.
 *
 * @param graph          Assembled presentation graph.
 * @param themePartPath  Part path of the theme.
 * @param key            Theme color key (e.g. `"accent1"`).
 * @returns              `{ partPath }` or `undefined` when the key or theme is absent.
 */
export function definitionOfThemeColorKey(
  graph: PresentationGraph,
  themePartPath: string,
  key: string,
): PartDefinition | undefined {
  const theme = graph.themes.get(themePartPath);
  if (theme === undefined) return undefined;
  if (!theme.clrScheme.has(key)) return undefined;
  return { partPath: themePartPath };
}

// ─── definitionOfRelId ────────────────────────────────────────────────────────

/**
 * Resolves a relationship Id to its target part path.
 *
 * @param graph       Assembled presentation graph.
 * @param sourcePart  Source part that owns the relationship.
 * @param relId       Relationship Id, e.g. `"rId1"`.
 * @returns           `{ targetPart }` or `undefined` when the Id is unknown.
 */
export function definitionOfRelId(
  graph: PresentationGraph,
  sourcePart: string,
  relId: string,
): RelDefinition | undefined {
  const resolved = graph.relationships.resolve(sourcePart, relId);
  if (resolved === undefined) return undefined;
  return { targetPart: resolved.resolvedTarget };
}
