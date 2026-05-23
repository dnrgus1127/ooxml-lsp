import { zipSync } from "fflate";
import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";

// ─── serializePackage ─────────────────────────────────────────────────────────

/**
 * Re-packages a loaded {@link OoxmlPackage} back into a ZIP archive.
 *
 * All parts in `pkg.parts` — including `[Content_Types].xml`, `.rels`, and
 * any modified parts — are written to the output verbatim (callers are
 * responsible for updating those parts before calling this function).
 *
 * Entry order is sorted by path for stable, deterministic output.
 *
 * @param pkg  The OOXML package to serialize.
 * @returns    A `Uint8Array` containing the ZIP-encoded package bytes.
 */
export function serializePackage(pkg: OoxmlPackage): Uint8Array {
  const sortedPaths = [...pkg.parts.keys()].sort();

  const zippable: Record<string, Uint8Array> = {};
  for (const path of sortedPaths) {
    const part = pkg.parts.get(path);
    if (part !== undefined) {
      zippable[path] = part.data;
    }
  }

  return zipSync(zippable);
}
