import type { Connection } from "vscode-languageserver/node.js";
import type { Diagnostic as LspDiagnostic } from "vscode-languageserver/node.js";
import type { OoxmlWorkspace } from "../workspace.js";
import { virtualUriFor } from "../dispatcher.js";
import { toLspDiagnostic } from "./convert.js";

// ─── publishAllPartDiagnostics ────────────────────────────────────────────────

/**
 * Merges semantic (layer 1) and MS SDK (layer 2) diagnostics by partPath and
 * pushes them to the LSP client via `connection.sendDiagnostics`.
 *
 * Parts that have no diagnostics receive an explicit empty array so the
 * client can clear any stale markers.
 *
 * Package-level diagnostics (no `partPath`) are skipped — they have no
 * virtual URI to attach to.
 *
 * Deduplication: when a semantic and an MS diagnostic share the same
 * (code, partPath, line, character), the semantic one wins and the MS one
 * is dropped.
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

  // ── Group semantic diagnostics by partPath ────────────────────────────────
  const byPart = new Map<string, LspDiagnostic[]>();

  for (const diag of analysis.diagnostics) {
    const partPath = diag.partPath;
    if (partPath === undefined || partPath === "") continue;

    const lspDiag = toLspDiagnostic(diag);
    const existing = byPart.get(partPath);
    if (existing !== undefined) {
      existing.push(lspDiag);
    } else {
      byPart.set(partPath, [lspDiag]);
    }
  }

  // ── Merge MS SDK diagnostics, deduplicating against semantic ones ──────────
  const msDiags = workspace.getMsDiagnostics(packageId);
  for (const diag of msDiags) {
    const partPath = diag.partPath;
    if (partPath === undefined || partPath === "") continue;

    const lspDiag = toLspDiagnostic(diag);
    const existing = byPart.get(partPath);
    if (existing !== undefined) {
      const isDuplicate = existing.some(
        (d) =>
          d.code === lspDiag.code &&
          d.range.start.line === lspDiag.range.start.line &&
          d.range.start.character === lspDiag.range.start.character,
      );
      if (!isDuplicate) {
        existing.push(lspDiag);
      }
    } else {
      byPart.set(partPath, [lspDiag]);
    }
  }

  // ── Publish diagnostics for parts that have entries ───────────────────────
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
