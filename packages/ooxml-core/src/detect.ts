import type { ContentTypeMap } from "./content-types/map.js";
import type { PackageKind } from "./types.js";

// ─── Content-type markers ─────────────────────────────────────────────────────

/**
 * Substring markers used to identify OOXML package kinds from Override
 * content-type values in `[Content_Types].xml`.
 *
 * Based on ECMA-376 Part 1 content-type registry:
 * - xlsx: spreadsheetml.sheet.main  (+ .template)
 * - docx: wordprocessingml.document.main  (+ .template)
 * - pptx: presentationml.presentation.main  (+ .template)
 */
const KIND_MARKERS: ReadonlyArray<readonly [PackageKind, readonly string[]]> = [
  [
    "xlsx",
    [
      "spreadsheetml.sheet.main",
      "spreadsheetml.template.main",
      "spreadsheetml.sheet+xml",
    ],
  ],
  [
    "docx",
    [
      "wordprocessingml.document.main",
      "wordprocessingml.template.main",
    ],
  ],
  [
    "pptx",
    [
      "presentationml.presentation.main",
      "presentationml.template.main",
    ],
  ],
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function kindFromContentType(ct: string): PackageKind | undefined {
  const lower = ct.toLowerCase();
  for (const [kind, markers] of KIND_MARKERS) {
    if (markers.some((m) => lower.includes(m))) return kind;
  }
  return undefined;
}

function detectFromContentTypeMap(map: ContentTypeMap): PackageKind | undefined {
  for (const ct of Object.values(map.overrides)) {
    const kind = kindFromContentType(ct);
    if (kind !== undefined) return kind;
  }
  return undefined;
}

function detectFromParts(parts: Map<string, Uint8Array>): PackageKind | undefined {
  if (parts.has("xl/workbook.xml")) return "xlsx";
  if (parts.has("word/document.xml")) return "docx";
  if (parts.has("ppt/presentation.xml")) return "pptx";
  return undefined;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Determines the OOXML package kind (`"xlsx"` | `"docx"` | `"pptx"`)
 * from the part map and an optional parsed content-type map.
 *
 * Resolution order:
 * 1. If `contentTypes` is provided, inspect Override entries for known
 *    content-type substrings (workbook → xlsx, document → docx, presentation → pptx).
 * 2. Fall back to well-known root-part path heuristics:
 *    - `xl/workbook.xml` → xlsx
 *    - `word/document.xml` → docx
 *    - `ppt/presentation.xml` → pptx
 *
 * Returns `undefined` when the kind cannot be determined.
 */
export function detectKind(
  parts: Map<string, Uint8Array>,
  contentTypes?: ContentTypeMap,
): PackageKind | undefined {
  if (contentTypes !== undefined) {
    const fromCT = detectFromContentTypeMap(contentTypes);
    if (fromCT !== undefined) return fromCT;
  }
  return detectFromParts(parts);
}
