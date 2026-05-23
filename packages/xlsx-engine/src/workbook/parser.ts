import {
  RelationshipGraph,
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Relationship, Diagnostic, XmlElement } from "@ooxml-tools/ooxml-core";
import type { WorksheetInfo, DefinedName } from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

/** Part path of the workbook — used as the source key in RelationshipGraph. */
const WORKBOOK_PART = "xl/workbook.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseWorkbookResult {
  sheets: WorksheetInfo[];
  definedNames: DefinedName[];
  diagnostics: Diagnostic[];
}

// ─── parseWorkbook ────────────────────────────────────────────────────────────

/**
 * Parses a `workbook.xml` XML string and resolves worksheet part paths via the
 * provided workbook relationships.
 *
 * - Extracts each `<sheet>` entry → {@link WorksheetInfo}.
 * - Extracts each `<definedName>` entry → {@link DefinedName}.
 * - Emits {@link DIAG_CODES.DANGLING_SHEET_REL} (OXML005) when a sheet's
 *   `r:id` has no matching relationship.
 *
 * @param xml  Raw XML text of `xl/workbook.xml`.
 * @param rels Relationships from `xl/_rels/workbook.xml.rels`.
 */
export function parseWorkbook(
  xml: string,
  rels: Relationship[],
): ParseWorkbookResult {
  const diagnostics: Diagnostic[] = [];
  const sheets: WorksheetInfo[] = [];
  const definedNames: DefinedName[] = [];

  // Build a local graph to resolve workbook-relative targets
  const graph = new RelationshipGraph();
  graph.addRelationships(WORKBOOK_PART, rels);

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `workbook.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "xlsx-engine",
      partPath: WORKBOOK_PART,
    });
    return { sheets, definedNames, diagnostics };
  }

  walkElements(ast, (el) => {
    const name = el.name;
    if (name === null) return;

    if (name === "sheet") {
      const sheetName = getAttr(el, "name");
      const sheetId = getAttr(el, "sheetId");
      const rId = getAttr(el, "r:id");

      if (sheetName === undefined || sheetId === undefined || rId === undefined) {
        return;
      }

      const resolved = graph.resolve(WORKBOOK_PART, rId);
      if (resolved === undefined) {
        diagnostics.push({
          severity: DiagnosticSeverity.error,
          code: DIAG_CODES.DANGLING_SHEET_REL,
          message: `Sheet "${sheetName}" references missing relationship r:id="${rId}"`,
          source: "xlsx-engine",
          partPath: WORKBOOK_PART,
        });
      }

      sheets.push({
        name: sheetName,
        sheetId,
        rId,
        partPath: resolved?.resolvedTarget,
      });
      return;
    }

    if (name === "definedName") {
      const defName = getAttr(el, "name");
      const refersTo = el.textContents
        .map((t) => t.text ?? "")
        .join("")
        .trim();

      if (defName !== undefined && refersTo.length > 0) {
        definedNames.push({ name: defName, refersTo });
      }
    }
  });

  return { sheets, definedNames, diagnostics };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
