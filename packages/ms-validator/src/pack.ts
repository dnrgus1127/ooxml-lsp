import { zipSync } from "fflate";
import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";

// Re-packages an OoxmlPackage into a ZIP Uint8Array using fflate.
export function packPackage(pkg: OoxmlPackage): Uint8Array {
  const sortedPaths = [...pkg.parts.keys()].sort();
  const zippable: Record<string, Uint8Array> = {};
  for (const p of sortedPaths) {
    const part = pkg.parts.get(p);
    if (part !== undefined) {
      zippable[p] = part.data;
    }
  }
  return zipSync(zippable);
}
