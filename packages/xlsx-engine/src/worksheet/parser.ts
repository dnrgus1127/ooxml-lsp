import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic, XmlElement } from "@ooxml-tools/ooxml-core";
import type { CellInfo } from "../types.js";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseWorksheetResult {
  /** Map from cell address (e.g. `"A1"`) to its parsed data. */
  cells: Map<string, CellInfo>;
  /** Value of `<dimension ref="..."/>`, if present. */
  dimension: string | undefined;
  diagnostics: Diagnostic[];
}

// ─── parseWorksheet ───────────────────────────────────────────────────────────

/**
 * Parses a worksheet XML string and returns a flat map of cell data.
 *
 * - Extracts `<dimension ref>` when present.
 * - For each `<c>`: reads `r` (address), `t` (type, default `"n"`),
 *   `s` (style index), `<v>` (raw value), `<f>` (formula).
 */
export function parseWorksheet(xml: string): ParseWorksheetResult {
  const diagnostics: Diagnostic[] = [];
  const cells = new Map<string, CellInfo>();
  let dimension: string | undefined;

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `worksheet parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "xlsx-engine",
    });
    return { cells, dimension, diagnostics };
  }

  walkElements(ast, (el) => {
    const name = el.name;
    if (name === null) return;

    if (name === "dimension") {
      dimension = getAttr(el, "ref");
      return "skip";
    }

    if (name === "c") {
      const ref = getAttr(el, "r");
      if (ref === undefined) return "skip";

      const type = getAttr(el, "t") ?? "n";
      const styleRaw = getAttr(el, "s");
      const styleIndex =
        styleRaw !== undefined ? parseInt(styleRaw, 10) : undefined;

      let value: string | undefined;
      let formula: string | undefined;

      for (const child of el.subElements) {
        if (child.name === "v") {
          value = child.textContents.map((t) => t.text ?? "").join("").trim();
          if (value.length === 0) value = undefined;
        } else if (child.name === "f") {
          formula = child.textContents.map((t) => t.text ?? "").join("").trim();
          if (formula.length === 0) formula = undefined;
        }
      }

      cells.set(ref, { ref, type, styleIndex, value, formula });
      return "skip"; // children already processed above
    }
  });

  return { cells, dimension, diagnostics };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
