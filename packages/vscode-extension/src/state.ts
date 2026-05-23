import type { PackageKind, OoxmlPackage } from "@ooxml-tools/sdk";

// ─── OoxmlExtensionState ──────────────────────────────────────────────────────

export interface PackageState {
  kind: PackageKind;
  /** part path → part text (editable, kept in sync by writable provider) */
  parts: Map<string, string>;
  /** Original file URI (string form) */
  originalUri: string;
  /**
   * The last-loaded OoxmlPackage from the SDK (used by save commands to
   * reconstruct the archive before serialization). Optional because tests that
   * only exercise tree/virtual-fs behaviour don't need a real package.
   */
  pkg?: OoxmlPackage | undefined;
}

/**
 * In-memory registry of all OOXML packages currently open in the extension.
 *
 * packageId is the URL-encoded form of the file URI — e.g.
 * encodeURIComponent("file:///Users/foo/doc.xlsx") — so it contains no
 * slashes and is safe to embed in the virtual URI authority component.
 */
export class OoxmlExtensionState {
  private readonly _packages = new Map<string, PackageState>();

  set(packageId: string, state: PackageState): void {
    this._packages.set(packageId, state);
  }

  get(packageId: string): PackageState | undefined {
    return this._packages.get(packageId);
  }

  delete(packageId: string): void {
    this._packages.delete(packageId);
  }

  has(packageId: string): boolean {
    return this._packages.has(packageId);
  }

  entries(): IterableIterator<[string, PackageState]> {
    return this._packages.entries();
  }
}
