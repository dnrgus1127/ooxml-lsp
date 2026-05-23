import type { PackageKind } from "@ooxml-tools/ooxml-core";

// ─── URI scheme helpers ───────────────────────────────────────────────────────

/**
 * Virtual URI format used by the OOXML LSP for part documents:
 *   `ooxml-${kind}://${packageId}/${partPath}`
 *
 * Example: `ooxml-xlsx://doc-abc/xl/workbook.xml`
 */

const KIND_PATTERN = /^ooxml-(xlsx|docx|pptx):\/\//;
const FULL_PATTERN = /^ooxml-(?:xlsx|docx|pptx):\/\/([^/]+)\/(.+)$/;

/**
 * Returns the OOXML kind embedded in a virtual URI scheme, or `undefined` if
 * the URI does not follow the `ooxml-${kind}://` convention.
 */
export function getKindForVirtualUri(uri: string): PackageKind | undefined {
  const m = KIND_PATTERN.exec(uri);
  if (m === null) return undefined;
  return m[1] as PackageKind;
}

/**
 * Extracts `{ packageId, partPath }` from a virtual URI.
 * Throws when the URI does not match the expected format.
 */
export function parsePackageIdAndPath(uri: string): {
  packageId: string;
  partPath: string;
} {
  const m = FULL_PATTERN.exec(uri);
  if (m === null) {
    throw new Error(`Invalid OOXML virtual URI: "${uri}"`);
  }
  return { packageId: m[1]!, partPath: m[2]! };
}

/**
 * Builds a virtual URI for a given package kind, package ID and part path.
 */
export function virtualUriFor(
  kind: PackageKind,
  packageId: string,
  partPath: string,
): string {
  return `ooxml-${kind}://${packageId}/${partPath}`;
}
