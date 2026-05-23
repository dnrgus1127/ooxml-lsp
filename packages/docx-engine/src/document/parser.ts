import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic, XmlElement } from "@ooxml-tools/ooxml-core";
import type {
  CommentRef,
  EndnoteRef,
  FootnoteRef,
  NumberingUsage,
  SectionInfo,
  StyleUsage,
} from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_PART_PATH = "word/document.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseDocumentXmlResult {
  partPath: string;
  sections: SectionInfo[];
  styleUsages: StyleUsage[];
  numberingUsages: NumberingUsage[];
  commentRefs: CommentRef[];
  footnoteRefs: FootnoteRef[];
  endnoteRefs: EndnoteRef[];
  diagnostics: Diagnostic[];
}

// ─── parseDocumentXml ─────────────────────────────────────────────────────────

/**
 * Parses a `word/document.xml` XML string and extracts semantic references.
 *
 * Extracts:
 * - `<w:pStyle>` / `<w:rStyle>` / `<w:tblStyle>` → {@link StyleUsage}
 * - `<w:numPr>` (`<w:numId>` + `<w:ilvl>`) → {@link NumberingUsage}
 * - `<w:commentReference>` → {@link CommentRef}
 * - `<w:footnoteReference>` → {@link FootnoteRef}
 * - `<w:endnoteReference>` → {@link EndnoteRef}
 * - `<w:sectPr>` (with `<w:pgSz>`) → {@link SectionInfo}
 *
 * @param xml      Raw XML text of `word/document.xml`.
 * @param partPath OPC part path, defaults to `"word/document.xml"`.
 */
export function parseDocumentXml(
  xml: string,
  partPath = DEFAULT_PART_PATH,
): ParseDocumentXmlResult {
  const diagnostics: Diagnostic[] = [];
  const sections: SectionInfo[] = [];
  const styleUsages: StyleUsage[] = [];
  const numberingUsages: NumberingUsage[] = [];
  const commentRefs: CommentRef[] = [];
  const footnoteRefs: FootnoteRef[] = [];
  const endnoteRefs: EndnoteRef[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `document.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return {
      partPath,
      sections,
      styleUsages,
      numberingUsages,
      commentRefs,
      footnoteRefs,
      endnoteRefs,
      diagnostics,
    };
  }

  walkElements(ast, (el) => {
    const name = el.name;
    if (name === null) return;

    // ── Style usages ──────────────────────────────────────────────────────────
    // Note: el.name is the LOCAL name without namespace prefix.
    // <w:pStyle> → name === "pStyle"
    if (name === "pStyle") {
      const styleId = getAttr(el, "w:val");
      if (styleId !== undefined) {
        styleUsages.push({ styleId, type: "paragraph", partPath });
      }
      return;
    }

    if (name === "rStyle") {
      const styleId = getAttr(el, "w:val");
      if (styleId !== undefined) {
        styleUsages.push({ styleId, type: "character", partPath });
      }
      return;
    }

    if (name === "tblStyle") {
      const styleId = getAttr(el, "w:val");
      if (styleId !== undefined) {
        styleUsages.push({ styleId, type: "table", partPath });
      }
      return;
    }

    // ── Numbering usages ──────────────────────────────────────────────────────
    if (name === "numPr") {
      let numId: number | undefined;
      let ilvl = 0;

      for (const child of el.subElements) {
        if (child.name === "numId") {
          const val = getAttr(child, "w:val");
          if (val !== undefined) numId = parseInt(val, 10);
        } else if (child.name === "ilvl") {
          const val = getAttr(child, "w:val");
          if (val !== undefined) ilvl = parseInt(val, 10);
        }
      }

      if (numId !== undefined) {
        numberingUsages.push({ numId, ilvl, partPath });
      }
      return "skip"; // children already processed
    }

    // ── Comment references ────────────────────────────────────────────────────
    if (name === "commentReference") {
      const idStr = getAttr(el, "w:id");
      if (idStr !== undefined) {
        commentRefs.push({ commentId: parseInt(idStr, 10), partPath });
      }
      return;
    }

    // ── Footnote references ───────────────────────────────────────────────────
    if (name === "footnoteReference") {
      const idStr = getAttr(el, "w:id");
      if (idStr !== undefined) {
        footnoteRefs.push({ footnoteId: parseInt(idStr, 10), partPath });
      }
      return;
    }

    // ── Endnote references ────────────────────────────────────────────────────
    if (name === "endnoteReference") {
      const idStr = getAttr(el, "w:id");
      if (idStr !== undefined) {
        endnoteRefs.push({ endnoteId: parseInt(idStr, 10), partPath });
      }
      return;
    }

    // ── Sections ──────────────────────────────────────────────────────────────
    if (name === "sectPr") {
      const index = sections.length;
      let pageWidth: number | undefined;
      let pageHeight: number | undefined;

      for (const child of el.subElements) {
        if (child.name === "pgSz") {
          const w = getAttr(child, "w:w");
          const h = getAttr(child, "w:h");
          if (w !== undefined) pageWidth = parseInt(w, 10);
          if (h !== undefined) pageHeight = parseInt(h, 10);
        }
      }

      sections.push({ index, pageWidth, pageHeight });
      return "skip"; // no need to descend into sectPr further
    }
  });

  return {
    partPath,
    sections,
    styleUsages,
    numberingUsages,
    commentRefs,
    footnoteRefs,
    endnoteRefs,
    diagnostics,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
