import type { InheritanceResolver } from "../inheritance/resolver.js";

// ─── Key alias map ────────────────────────────────────────────────────────────

/**
 * Maps alternate theme color key names to their canonical
 * `clrScheme` key as stored by {@link parseTheme}.
 *
 * Canonical keys: dk1 lt1 dk2 lt2 accent1–6 hlink folHlink
 * Common aliases used in DrawingML `<a:schemeClr val="...">`:
 *   bg1 / bg2  →  lt1 / lt2   (background 1/2 = light 1/2)
 *   tx1 / tx2  →  dk1 / dk2   (text 1/2 = dark 1/2)
 *   hyperlink        →  hlink
 *   followedHyperlink →  folHlink
 */
const KEY_ALIASES: Record<string, string> = {
  bg1: "lt1",
  bg2: "lt2",
  tx1: "dk1",
  tx2: "dk2",
  hyperlink: "hlink",
  followedHyperlink: "folHlink",
};

// ─── Utility functions ────────────────────────────────────────────────────────

/**
 * Normalises a theme color key by resolving any alias to its canonical name.
 * Returns the key unchanged if it is already canonical.
 *
 * @example
 * resolveThemeColorKey("bg1")  // → "lt1"
 * resolveThemeColorKey("accent1") // → "accent1"
 */
export function resolveThemeColorKey(key: string): string {
  return KEY_ALIASES[key] ?? key;
}

/**
 * Looks up a color from a `clrScheme` Map, resolving key aliases.
 *
 * @param clrScheme  The color scheme map from {@link ThemeInfo}.
 * @param key        Canonical or alias key (e.g. `"accent1"`, `"bg1"`).
 * @returns          The hex color string (e.g. `"#4472C4"`) or `undefined`.
 */
export function resolveThemeColorFromScheme(
  clrScheme: Map<string, string>,
  key: string,
): string | undefined {
  return clrScheme.get(resolveThemeColorKey(key));
}

/**
 * Resolves a theme color for a slide context, with alias normalisation.
 *
 * Combines {@link InheritanceResolver.resolveThemeColor} with
 * {@link resolveThemeColorKey} so callers can pass either canonical
 * or alias keys.
 *
 * @param resolver       The inheritance resolver for the presentation graph.
 * @param slidePartPath  Part path of the slide.
 * @param key            Canonical or alias color key.
 */
export function resolveSlideThemeColor(
  resolver: InheritanceResolver,
  slidePartPath: string,
  key: string,
): string | undefined {
  return resolver.resolveThemeColor(slidePartPath, resolveThemeColorKey(key));
}
