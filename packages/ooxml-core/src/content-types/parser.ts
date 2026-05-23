import { parseXml } from "../xml/parse.js";
import { walkElements } from "../xml/walk.js";
import type { XmlElement } from "../xml/parse.js";
import { createDiagnostic, DIAG_CODES } from "../diagnostics.js";
import { DiagnosticSeverity } from "../types.js";
import type { Diagnostic } from "../types.js";
import { ContentTypeMap } from "./map.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const _CT_NS =
  "http://schemas.openxmlformats.org/package/2006/content-types";

// ─── Result type ──────────────────────────────────────────────────────────────

export interface ParseContentTypesResult {
  map: ContentTypeMap;
  diagnostics: Diagnostic[];
}

// ─── parseContentTypes ────────────────────────────────────────────────────────

/**
 * Parses a `[Content_Types].xml` string into a {@link ContentTypeMap}.
 *
 * The OPC spec (ECMA-376 Part 2 §10.1) defines two element types:
 *   - `<Default Extension="…" ContentType="…"/>` — extension-based fallback
 *   - `<Override PartName="…" ContentType="…"/>` — exact part-path match
 *
 * `@xml-tools/parser` handles the XML; element names are already local
 * (no namespace prefix needed in the comparison).
 */
export function parseContentTypes(xml: string): ParseContentTypesResult {
  const diagnostics: Diagnostic[] = [];
  const map = new ContentTypeMap();

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push(
      createDiagnostic({
        severity: DiagnosticSeverity.error,
        code: DIAG_CODES.MALFORMED_XML,
        message: `[Content_Types].xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      }),
    );
    return { map, diagnostics };
  }

  walkElements(ast, (el) => {
    const name = el.name;
    if (name === null) return;

    if (name === "Default") {
      const ext = getAttr(el, "Extension");
      const ct = getAttr(el, "ContentType");
      if (ext !== undefined && ct !== undefined) {
        map.addDefault(ext, ct);
      }
    } else if (name === "Override") {
      const partName = getAttr(el, "PartName");
      const ct = getAttr(el, "ContentType");
      if (partName !== undefined && ct !== undefined) {
        map.addOverride(partName, ct);
      }
    }
  });

  return { map, diagnostics };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns the string value of a named attribute, or `undefined` if absent/invalid. */
function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
