import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { XmlElement } from "@ooxml-tools/ooxml-core";

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * Color scheme key element local names (WITHOUT namespace prefix).
 * el.name from @xml-tools/ast is the local name only (e.g. "dk1" not "a:dk1").
 */
const COLOR_KEY_ELEMENTS = new Set([
  "dk1",
  "lt1",
  "dk2",
  "lt2",
  "accent1",
  "accent2",
  "accent3",
  "accent4",
  "accent5",
  "accent6",
  "hlink",
  "folHlink",
]);

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseThemeResult {
  /** Color scheme: key (e.g. "accent1") → hex string (e.g. "#4472C4") */
  clrScheme: Map<string, string>;
  fontScheme: { major: string; minor: string };
}

// ─── parseTheme ───────────────────────────────────────────────────────────────

/**
 * Parses a theme XML string (`ppt/theme/themeN.xml`) and extracts:
 * - Color scheme entries from `<a:clrScheme>` (srgbClr and sysClr)
 * - Font scheme major/minor typefaces from `<a:fontScheme>`
 *
 * Color scheme keys: dk1, lt1, dk2, lt2, accent1–6, hlink, folHlink
 * Values are hex strings prefixed with `#` (e.g. `"#4472C4"`).
 * For sysClr, the `lastClr` attribute is used as the resolved hex value.
 *
 * @param xml Raw XML text of a theme part.
 */
export function parseTheme(xml: string): ParseThemeResult {
  const clrScheme = new Map<string, string>();
  let major = "";
  let minor = "";

  // State machine for color key tracking
  let currentColorKey: string | null = null;
  // State machine for font scheme context
  let inMajorFont = false;
  let inMinorFont = false;

  const { ast } = parseXml(xml);

  walkElements(ast, (el) => {
    if (el.name === null) return;

    // ── Color scheme key elements (dk1, accent1, etc. — local names, no "a:" prefix) ──
    if (COLOR_KEY_ELEMENTS.has(el.name)) {
      // el.name is already the local name (e.g. "dk1", "accent1")
      currentColorKey = el.name;
      return;
    }

    // ── srgbClr: hex color value (el.name === "srgbClr", ns === "a") ──
    if (el.name === "srgbClr") {
      if (currentColorKey !== null) {
        const val = getAttr(el, "val");
        if (val !== undefined) {
          clrScheme.set(currentColorKey, `#${val.toUpperCase()}`);
        }
        currentColorKey = null;
      }
      return;
    }

    // ── sysClr: system color — use lastClr as resolved hex ──
    if (el.name === "sysClr") {
      if (currentColorKey !== null) {
        const lastClr = getAttr(el, "lastClr");
        if (lastClr !== undefined) {
          clrScheme.set(currentColorKey, `#${lastClr.toUpperCase()}`);
        }
        currentColorKey = null;
      }
      return;
    }

    // ── Font scheme context (local names, no "a:" prefix) ──
    if (el.name === "majorFont") {
      inMajorFont = true;
      inMinorFont = false;
      return;
    }
    if (el.name === "minorFont") {
      inMinorFont = true;
      inMajorFont = false;
      return;
    }

    // ── Latin typeface (inside majorFont / minorFont) ──
    if (el.name === "latin") {
      const typeface = getAttr(el, "typeface");
      if (typeface !== undefined) {
        if (inMajorFont) {
          major = typeface;
          inMajorFont = false;
        } else if (inMinorFont) {
          minor = typeface;
          inMinorFont = false;
        }
      }
    }
  });

  return { clrScheme, fontScheme: { major, minor } };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
