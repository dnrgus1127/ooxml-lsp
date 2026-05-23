import { DIAG_CODES, DiagnosticSeverity } from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { StyleInfo } from "../types.js";

// ─── StyleIndex ───────────────────────────────────────────────────────────────

export interface StyleIndexWithDiagnostics {
  index: StyleIndex;
  diagnostics: Diagnostic[];
}

/**
 * In-memory index of all styles from `word/styles.xml`.
 *
 * - `byId` — O(1) lookup by `styleId`.
 * - `resolveChain(id)` — follows `basedOn` links from leaf to root,
 *   stopping at any cycle boundary to prevent infinite loops.
 */
export class StyleIndex {
  /** All styles keyed by `styleId`. */
  readonly byId: Map<string, StyleInfo>;

  private constructor(byId: Map<string, StyleInfo>) {
    this.byId = byId;
  }

  // ─── Factory ────────────────────────────────────────────────────────────────

  /**
   * Builds a {@link StyleIndex} from an array of parsed styles.
   * Silently ignores any cycles (use {@link fromWithDiagnostics} to surface them).
   */
  static from(styles: StyleInfo[]): StyleIndex {
    return StyleIndex.fromWithDiagnostics(styles).index;
  }

  /**
   * Builds a {@link StyleIndex} and returns any diagnostics (e.g. cycle detection).
   */
  static fromWithDiagnostics(
    styles: StyleInfo[],
    partPath = "word/styles.xml",
  ): StyleIndexWithDiagnostics {
    const byId = new Map<string, StyleInfo>();
    for (const style of styles) {
      byId.set(style.styleId, style);
    }

    const diagnostics: Diagnostic[] = [];
    const cycleReported = new Set<string>();

    // Detect cycles in basedOn chains
    for (const style of styles) {
      if (style.basedOn === undefined) continue;

      const visited = new Set<string>();
      let current: StyleInfo | undefined = style;

      while (current !== undefined) {
        if (visited.has(current.styleId)) {
          // Cycle detected — report once per cycle root
          if (!cycleReported.has(current.styleId)) {
            cycleReported.add(current.styleId);
            diagnostics.push({
              severity: DiagnosticSeverity.error,
              code: DIAG_CODES.BASEDON_CYCLE,
              message: `Style "${current.styleId}" has a circular basedOn reference`,
              source: "docx-engine",
              partPath,
            });
          }
          break;
        }
        visited.add(current.styleId);
        current =
          current.basedOn !== undefined
            ? byId.get(current.basedOn)
            : undefined;
      }
    }

    return { index: new StyleIndex(byId), diagnostics };
  }

  // ─── resolveChain ──────────────────────────────────────────────────────────

  /**
   * Returns the inheritance chain for a style, from the requested style up to
   * the root (no `basedOn`). The first element is the requested style itself.
   *
   * Returns `[]` if `styleId` is not found.
   * Stops at any cycle boundary (never loops infinitely).
   */
  resolveChain(styleId: string): StyleInfo[] {
    const chain: StyleInfo[] = [];
    const seen = new Set<string>();

    let current = this.byId.get(styleId);

    while (current !== undefined) {
      if (seen.has(current.styleId)) break; // cycle guard
      seen.add(current.styleId);
      chain.push(current);

      current =
        current.basedOn !== undefined
          ? this.byId.get(current.basedOn)
          : undefined;
    }

    return chain;
  }
}
