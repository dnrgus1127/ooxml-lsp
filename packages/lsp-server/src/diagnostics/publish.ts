import type { Connection } from "vscode-languageserver/node.js";
import type { OoxmlWorkspace } from "../workspace.js";
import { virtualUriFor } from "../dispatcher.js";
import { toLspDiagnostic } from "./convert.js";

// ─── publishAllPartDiagnostics ────────────────────────────────────────────────

/**
 * Groups the analysis diagnostics by `partPath` and pushes them to the LSP
 * client via `connection.sendDiagnostics`.
 *
 * Parts that have no diagnostics receive an explicit empty array so the
 * client can clear any stale markers.
 *
 * Package-level diagnostics (no `partPath`) are skipped — they have no
 * virtual URI to attach to.
 */
export function publishAllPartDiagnostics(
  workspace: OoxmlWorkspace,
  connection: Connection,
  packageId: string,
): void {
  const entry = workspace.getEntry(packageId);
  if (entry === undefined) return;

  const { pkg, analysis } = entry;
  const kind = pkg.kind;

  // ── Group diagnostics by partPath ─────────────────────────────────────────
  const byPart = new Map<string, ReturnType<typeof toLspDiagnostic>[]>();

  for (const diag of analysis.diagnostics) {
    const partPath = diag.partPath;
    if (partPath === undefined || partPath === "") continue; // package-level

    const lspDiag = toLspDiagnostic(diag);
    const existing = byPart.get(partPath);
    if (existing !== undefined) {
      existing.push(lspDiag);
    } else {
      byPart.set(partPath, [lspDiag]);
    }
  }

  // ── Publish diagnostics for parts that have errors ─────────────────────────
  for (const [partPath, diagnostics] of byPart) {
    connection.sendDiagnostics({
      uri: virtualUriFor(kind, packageId, partPath),
      diagnostics,
    });
  }

  // ── Clear diagnostics for clean parts ─────────────────────────────────────
  for (const [partPath] of pkg.parts) {
    if (!byPart.has(partPath)) {
      connection.sendDiagnostics({
        uri: virtualUriFor(kind, packageId, partPath),
        diagnostics: [],
      });
    }
  }
}
