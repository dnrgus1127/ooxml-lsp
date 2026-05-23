import type { PackageKind } from "@ooxml-tools/sdk";

// ─── OoxmlExtensionState ──────────────────────────────────────────────────────

export interface PackageState {
  kind: PackageKind;
  /** part path → part text */
  parts: Map<string, string>;
  /** Original file URI (vscode.Uri.fsPath) */
  originalUri: string;
}

/**
 * In-memory registry of all OOXML packages currently open in the extension.
 *
 * packageId is the string form of the file URI, e.g.
 * "file:///Users/foo/doc.xlsx".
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
