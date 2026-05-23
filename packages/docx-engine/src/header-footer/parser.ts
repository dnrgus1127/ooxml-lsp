import {
  parseXml,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic, XmlElement } from "@ooxml-tools/ooxml-core";
import type { HeaderFooterInfo, HeaderFooterKind } from "../types.js";
import { collectText } from "../util.js";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseHeaderFooterResult {
  info: HeaderFooterInfo | undefined;
  diagnostics: Diagnostic[];
}

// ─── parseHeaderFooter ────────────────────────────────────────────────────────

/**
 * Parses a `word/header*.xml` or `word/footer*.xml` XML string.
 *
 * Determines `kind` from the root element local name:
 * - `"hdr"` → `"header"`
 * - `"ftr"` → `"footer"`
 *
 * @param xml      Raw XML text of the header or footer part.
 * @param partPath OPC part path (e.g. `"word/header1.xml"`).
 */
export function parseHeaderFooter(
  xml: string,
  partPath: string,
): ParseHeaderFooterResult {
  const diagnostics: Diagnostic[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `${partPath} parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return { info: undefined, diagnostics };
  }

  const root = ast.rootElement as XmlElement | null;
  if (root === null) {
    return { info: undefined, diagnostics };
  }

  const rootName = root.name;
  let kind: HeaderFooterKind;

  if (rootName === "hdr") {
    kind = "header";
  } else if (rootName === "ftr") {
    kind = "footer";
  } else {
    // Unknown root element — not a header/footer part
    return { info: undefined, diagnostics };
  }

  const textContent = collectText(root);

  return { info: { partPath, kind, textContent }, diagnostics };
}
