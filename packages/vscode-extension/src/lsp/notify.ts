import {
  OOXML_PACKAGE_LOADED,
} from "@ooxml-tools/lsp-server";
import type { PackageKind } from "@ooxml-tools/sdk";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LspClientLike {
  sendRequest(method: string, params: unknown): Promise<unknown>;
}

export interface PartEntry {
  path: string;
  contentType: string;
  text?: string | undefined;
}

// ─── sendPackageLoaded ────────────────────────────────────────────────────────

/**
 * Sends the `ooxml/packageLoaded` custom request to the language client.
 *
 * @param client - The language client (injectable for tests).
 * @param packageId - Stable identifier for the opened package.
 * @param kind - OOXML format kind (xlsx | docx | pptx).
 * @param parts - Array of part descriptors to send to the server.
 */
export async function sendPackageLoaded(
  client: LspClientLike,
  packageId: string,
  kind: PackageKind,
  parts: PartEntry[],
): Promise<void> {
  await client.sendRequest(OOXML_PACKAGE_LOADED, {
    packageId,
    kind,
    parts,
  });
}
