import type { PackageKind } from "@ooxml-tools/ooxml-core";

// ─── URI scheme helpers ───────────────────────────────────────────────────────

/**
 * Virtual URI format used by the OOXML LSP for part documents:
 *   `ooxml-${kind}://${packageId}/${partPath}`
 *
 * Example: `ooxml-xlsx://doc-abc/xl/workbook.xml`
 */

// URI form: `ooxml-${kind}:/${base64url(packageId)}/${partPath}`
// The packageId is base64url-encoded into the path so that values containing
// `:` or `/` (e.g. `file:///Users/...`) don't get mangled by VS Code's
// authority normalization.
const KIND_PATTERN = /^ooxml-(xlsx|docx|pptx):/;
const PATH_PATTERN = /^ooxml-(?:xlsx|docx|pptx):\/+([^/]+)\/(.+)$/;

/**
 * Returns the OOXML kind embedded in a virtual URI scheme, or `undefined` if
 * the URI does not start with the `ooxml-${kind}:` convention.
 */
export function getKindForVirtualUri(uri: string): PackageKind | undefined {
  const m = KIND_PATTERN.exec(uri);
  if (m === null) return undefined;
  return m[1] as PackageKind;
}

/**
 * Extracts `{ packageId, partPath }` from a virtual URI. Accepts both the
 * single-slash (new) and double-slash (legacy) serializations VS Code may
 * emit. Throws when the URI does not match the expected shape.
 */
export function parsePackageIdAndPath(uri: string): {
  packageId: string;
  partPath: string;
} {
  const m = PATH_PATTERN.exec(uri);
  if (m === null) {
    throw new Error(`Invalid OOXML virtual URI: "${uri}"`);
  }
  const head = m[1]!;
  const partPath = m[2]!;
  try {
    const packageId = Buffer.from(head, "base64url").toString();
    if (packageId.length > 0) {
      return { packageId, partPath };
    }
  } catch {
    /* fall through */
  }
  // Legacy: head was the raw packageId.
  return { packageId: head, partPath };
}

/**
 * Builds a virtual URI for a given package kind, package ID and part path.
 * The packageId is base64url-encoded so colon/slash-bearing IDs survive
 * VS Code's Uri normalization round-trips.
 */
export function virtualUriFor(
  kind: PackageKind,
  packageId: string,
  partPath: string,
): string {
  const encoded = Buffer.from(packageId).toString("base64url");
  return `ooxml-${kind}:/${encoded}/${partPath}`;
}
