import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { MissingLink, ResolvedChain } from "../inheritance/resolver.js";
import { PPTX_DIAG_CODES } from "./codes.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SOURCE = "pptx-engine";

function diag(
  code: string,
  message: string,
  partPath?: string,
): Diagnostic {
  return {
    severity: DiagnosticSeverity.error,
    code,
    message,
    source: SOURCE,
    ...(partPath !== undefined && { partPath }),
  };
}

// ─── Rule: missingInheritanceLinks ────────────────────────────────────────────

/**
 * Emits diagnostics for each broken link in a slide's inheritance chain.
 *
 * - PPTX001 when the layout part is missing
 * - PPTX002 when the slide master part is missing
 * - PPTX003 when the theme part is missing
 *
 * @param slidePartPath  Part path of the slide being checked.
 * @param chain          Resolved chain from {@link InheritanceResolver}.
 */
export function missingInheritanceLinks(
  slidePartPath: string,
  chain: ResolvedChain,
): Diagnostic[] {
  return chain.missingLinks.map((link: MissingLink) => {
    switch (link.step) {
      case "layout":
        return diag(
          PPTX_DIAG_CODES.LAYOUT_MISSING,
          `Slide "${slidePartPath}" references layout "${link.partPath}" which is missing from the package`,
          slidePartPath,
        );
      case "master":
        return diag(
          PPTX_DIAG_CODES.MASTER_MISSING,
          `Layout for slide "${slidePartPath}" references master "${link.partPath}" which is missing from the package`,
          slidePartPath,
        );
      case "theme":
        return diag(
          PPTX_DIAG_CODES.THEME_MISSING,
          `Master for slide "${slidePartPath}" references theme "${link.partPath}" which is missing from the package`,
          slidePartPath,
        );
    }
  });
}
