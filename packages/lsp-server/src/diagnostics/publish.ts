import type { Connection } from "vscode-languageserver/node.js";
import type { Diagnostic as LspDiagnostic } from "vscode-languageserver/node.js";
import type { Diagnostic as SdkDiagnostic } from "@ooxml-tools/sdk";
import type { OoxmlWorkspace } from "../workspace.js";
import { virtualUriFor } from "../dispatcher.js";
import { toLspDiagnostic } from "./convert.js";
import { locateXPath } from "./xpath-locate.js";

const TEXT_DECODER = new TextDecoder();

function partText(workspace: OoxmlWorkspace, packageId: string, partPath: string): string | undefined {
  const entry = workspace.getEntry(packageId);
  if (entry === undefined) return undefined;
  const part = entry.pkg.parts.get(partPath);
  if (part === undefined) return undefined;
  try {
    return TEXT_DECODER.decode(part.data);
  } catch {
    return undefined;
  }
}

function rangeIsAbsent(diag: SdkDiagnostic): boolean {
  if (diag.range === undefined) return true;
  return (
    diag.range.start.line === 0 &&
    diag.range.start.character === 0 &&
    diag.range.end.line === 0 &&
    diag.range.end.character === 0
  );
}

/**
 * Returns an LSP-shaped diagnostic, populating `range` from the SDK
 * diagnostic's `xpath` when no explicit range is available.
 */
function toLspWithLocation(
  diag: SdkDiagnostic,
  text: string | undefined,
): LspDiagnostic {
  if (
    diag.xpath !== undefined &&
    text !== undefined &&
    rangeIsAbsent(diag)
  ) {
    const range = locateXPath(text, diag.xpath);
    if (range !== undefined) {
      return toLspDiagnostic({ ...diag, range });
    }
  }
  return toLspDiagnostic(diag);
}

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

    const text = partText(workspace, packageId, partPath);
    const lspDiag = toLspWithLocation(diag, text);
    const existing = byPart.get(partPath);
    if (existing !== undefined) {
      existing.push(lspDiag);
    } else {
      byPart.set(partPath, [lspDiag]);
    }
  }

  // ── Merge XML schema diagnostics ──────────────────────────────────────────
  const schemaDiags = workspace.getSchemaDiagnostics(packageId);
  for (const diag of schemaDiags) {
    const partPath = diag.partPath;
    if (partPath === undefined || partPath === "") continue;

    const text = partText(workspace, packageId, partPath);
    const lspDiag = toLspWithLocation(diag, text);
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

  // ── Merge MS SDK diagnostics, deduplicating against semantic ones ──────────
  const msDiags = workspace.getMsDiagnostics(packageId);
  for (const diag of msDiags) {
    const partPath = diag.partPath;
    if (partPath === undefined || partPath === "") continue;

    const text = partText(workspace, packageId, partPath);
    const lspDiag = toLspWithLocation(diag, text);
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
