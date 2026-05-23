import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic, XmlElement } from "@ooxml-tools/ooxml-core";
import type { StyleInfo, StyleType } from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_PART_PATH = "word/styles.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseStylesResult {
  styles: StyleInfo[];
  diagnostics: Diagnostic[];
}

// ─── parseStyles ──────────────────────────────────────────────────────────────

/**
 * Parses a `word/styles.xml` XML string and extracts all style definitions.
 *
 * @param xml      Raw XML text of `word/styles.xml`.
 * @param partPath OPC part path, defaults to `"word/styles.xml"`.
 */
export function parseStyles(
  xml: string,
  partPath = DEFAULT_PART_PATH,
): ParseStylesResult {
  const diagnostics: Diagnostic[] = [];
  const styles: StyleInfo[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `styles.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return { styles, diagnostics };
  }

  walkElements(ast, (el) => {
    // el.name is LOCAL name (no namespace prefix)
    // <w:style> → name === "style"
    if (el.name !== "style") return;

    const styleId = getAttr(el, "w:styleId");
    const typeRaw = getAttr(el, "w:type");

    if (styleId === undefined || typeRaw === undefined) return;

    const type = typeRaw as StyleType;
    const isDefault = getAttr(el, "w:default") === "1";

    let name = styleId; // fallback if <w:name> is missing
    let basedOn: string | undefined;
    let next: string | undefined;
    let link: string | undefined;

    for (const child of el.subElements) {
      switch (child.name) {
        case "name": {
          const val = getAttr(child, "w:val");
          if (val !== undefined) name = val;
          break;
        }
        case "basedOn": {
          basedOn = getAttr(child, "w:val");
          break;
        }
        case "next": {
          next = getAttr(child, "w:val");
          break;
        }
        case "link": {
          link = getAttr(child, "w:val");
          break;
        }
      }
    }

    const info: StyleInfo = { styleId, type, name, isDefault };
    if (basedOn !== undefined) info.basedOn = basedOn;
    if (next !== undefined) info.next = next;
    if (link !== undefined) info.link = link;

    styles.push(info);
    return "skip"; // children already processed above
  });

  return { styles, diagnostics };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
