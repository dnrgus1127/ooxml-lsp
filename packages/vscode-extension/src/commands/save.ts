import { updatePart, serializePackage } from "@ooxml-tools/sdk";
import type { OoxmlExtensionState } from "../state.js";

// ─── Injectable types ─────────────────────────────────────────────────────────

export type WriteFileFn = (uri: string, content: Uint8Array) => Promise<void>;
export type UpdatePartFn = typeof updatePart;
export type SerializePackageFn = typeof serializePackage;

// ─── savePackage ──────────────────────────────────────────────────────────────

/**
 * Saves all open OOXML packages back to their original file paths.
 *
 * For each package in state:
 *  1. Applies all in-memory text parts onto the stored OoxmlPackage via
 *     `updatePart` (returns a new immutable package each time).
 *  2. Calls `serializePackage` to produce ZIP bytes.
 *  3. Writes the bytes to `state.originalUri` via the injectable `writeFile`.
 *
 * @param packageId        - ID of the package to save.
 * @param state            - Extension state holding all open packages.
 * @param writeFile        - Injectable file-write function.
 * @param updatePartFn     - Injectable `updatePart` (defaults to SDK impl).
 * @param serializePkgFn   - Injectable `serializePackage` (defaults to SDK).
 */
export async function savePackage(
  packageId: string,
  state: OoxmlExtensionState,
  writeFile: WriteFileFn,
  updatePartFn: UpdatePartFn = updatePart,
  serializePkgFn: SerializePackageFn = serializePackage,
): Promise<void> {
  const entry = state.get(packageId);
  if (entry === undefined || entry.pkg === undefined) return;

  let pkg = entry.pkg;

  // Apply every text part currently in state onto the package.
  for (const [path, text] of entry.parts) {
    pkg = updatePartFn(pkg, path, text);
  }

  const bytes = serializePkgFn(pkg);
  await writeFile(entry.originalUri, bytes);
}

// ─── registerSavePackage ──────────────────────────────────────────────────────

/**
 * Registers the "ooxml.savePackage" command.
 *
 * At runtime the command saves all open packages. For the active-document
 * variant, call `savePackage` directly with the relevant packageId.
 */
export function registerSavePackage(
  registerCommand: (
    cmd: string,
    fn: () => Promise<void>,
  ) => { dispose(): void },
  state: OoxmlExtensionState,
  writeFile: WriteFileFn,
): { dispose(): void } {
  return registerCommand("ooxml.savePackage", async () => {
    for (const [packageId] of state.entries()) {
      await savePackage(packageId, state, writeFile);
    }
  });
}
