import type { OoxmlPackage, OoxmlPart } from "@ooxml-tools/ooxml-core";

// ─── updatePart ───────────────────────────────────────────────────────────────

/**
 * Returns a new {@link OoxmlPackage} with the part at `path` replaced by
 * UTF-8–encoded `text`.
 *
 * The original package is not mutated. All other parts are shared by reference
 * with the original (shallow clone of the `parts` Map).
 *
 * @param pkg   The source OOXML package.
 * @param path  Part path to update or create (e.g. `"xl/workbook.xml"`).
 * @param text  New UTF-8 text content for the part.
 * @returns     A new {@link OoxmlPackage} with the updated part.
 */
export function updatePart(
  pkg: OoxmlPackage,
  path: string,
  text: string,
): OoxmlPackage {
  const data = new TextEncoder().encode(text);
  const updatedPart: OoxmlPart = { path, data };

  const parts = new Map<string, OoxmlPart>(pkg.parts);
  parts.set(path, updatedPart);

  return {
    kind: pkg.kind,
    parts,
    contentTypes: pkg.contentTypes,
    relationships: pkg.relationships,
  };
}
