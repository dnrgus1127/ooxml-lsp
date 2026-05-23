import { updatePart, serializePackage } from "@ooxml-tools/sdk";
import type { OoxmlExtensionState } from "../state.js";

// ─── Injectable types ─────────────────────────────────────────────────────────

export interface SaveDialogOptions {
  defaultUri?: string;
  filters?: Record<string, string[]>;
}

export type ShowSaveDialogFn = (
  opts: SaveDialogOptions,
) => Promise<{ toString(): string } | undefined>;
export type WriteFileFn = (uri: string, content: Uint8Array) => Promise<void>;

// ─── registerSaveAs ───────────────────────────────────────────────────────────

/**
 * Registers the "ooxml.saveAsNewPackage" command.
 *
 * Shows a save-dialog, then serializes all current parts and writes the ZIP to
 * the chosen path.
 */
export function registerSaveAs(
  registerCommand: (
    cmd: string,
    fn: (packageId: string) => Promise<void>,
  ) => { dispose(): void },
  state: OoxmlExtensionState,
  showSaveDialog: ShowSaveDialogFn,
  writeFile: WriteFileFn,
): { dispose(): void } {
  return registerCommand(
    "ooxml.saveAsNewPackage",
    async (packageId: string) => {
      const entry = state.get(packageId);
      if (entry === undefined || entry.pkg === undefined) return;

      const targetUri = await showSaveDialog({
        defaultUri: entry.originalUri,
        filters: {
          "OOXML Package": ["xlsx", "docx", "pptx"],
          "All Files": ["*"],
        },
      });
      if (targetUri === undefined) return;

      let pkg = entry.pkg;
      for (const [path, text] of entry.parts) {
        pkg = updatePart(pkg, path, text);
      }

      const bytes = serializePackage(pkg);
      await writeFile(targetUri.toString(), bytes);
    },
  );
}
