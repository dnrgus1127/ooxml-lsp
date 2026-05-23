import { parseXml } from "../xml/parse.js";
import { walkElements } from "../xml/walk.js";
import type { XmlElement } from "../xml/parse.js";
import { createDiagnostic, DIAG_CODES } from "../diagnostics.js";
import { DiagnosticSeverity } from "../types.js";
import type { Diagnostic, Relationship, RelationshipTargetMode } from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const _RELS_NS =
  "http://schemas.openxmlformats.org/package/2006/relationships";

// ─── Result type ──────────────────────────────────────────────────────────────

export interface ParseRelationshipsResult {
  rels: Relationship[];
  diagnostics: Diagnostic[];
}

// ─── parseRelationships ───────────────────────────────────────────────────────

/**
 * Parses a `.rels` XML string into a list of {@link Relationship} objects.
 *
 * OPC relationships XML (ECMA-376 Part 2 §9) contains `<Relationship>` elements
 * with the attributes `Id`, `Type`, `Target`, and optional `TargetMode`.
 * TargetMode defaults to "Internal" when absent.
 */
export function parseRelationships(
  sourcePart: string,
  xml: string,
): ParseRelationshipsResult {
  const diagnostics: Diagnostic[] = [];
  const rels: Relationship[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push(
      createDiagnostic({
        severity: DiagnosticSeverity.error,
        code: DIAG_CODES.MALFORMED_XML,
        message: `${sourcePart}: .rels parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
        partPath: sourcePart,
      }),
    );
    return { rels, diagnostics };
  }

  walkElements(ast, (el) => {
    if (el.name !== "Relationship") return;

    const id = getAttr(el, "Id");
    const type = getAttr(el, "Type");
    const target = getAttr(el, "Target");
    const targetModeRaw = getAttr(el, "TargetMode");

    if (id === undefined || type === undefined || target === undefined) return;

    const targetMode: RelationshipTargetMode =
      targetModeRaw === "External" ? "External" : "Internal";

    rels.push({ id, type, target, targetMode });
  });

  return { rels, diagnostics };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
