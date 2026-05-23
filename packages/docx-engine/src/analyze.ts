import type { Diagnostic, OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { DocumentGraph, DocumentPartInfo, HeaderFooterInfo } from "./types.js";
import { parseDocumentXml } from "./document/parser.js";
import { parseStyles } from "./styles/parser.js";
import { StyleIndex } from "./styles/index.js";
import { parseNumbering } from "./numbering/parser.js";
import { NumberingIndex } from "./numbering/index.js";
import { parseComments } from "./comments/parser.js";
import { parseFootnotes } from "./footnotes/parser.js";
import { parseEndnotes } from "./endnotes/parser.js";
import { parseHeaderFooter } from "./header-footer/parser.js";
import { CommentIndex, FootnoteIndex, EndnoteIndex } from "./notes/index.js";
import { runDocxDiagnostics } from "./diagnostics/run.js";
import { decodeBytes } from "./util.js";

// ─── Content-type constants ───────────────────────────────────────────────────

const CT_HEADER =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml";
const CT_FOOTER =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml";

// ─── analyzeDocx ──────────────────────────────────────────────────────────────

/**
 * Assembles a {@link DocumentGraph} from a loaded {@link OoxmlPackage} and
 * runs all docx semantic diagnostics against it.
 *
 * Steps:
 *  1. Parse `word/document.xml` → semantic references.
 *  2. Parse `word/styles.xml` → {@link StyleIndex} (with cycle detection).
 *  3. Parse `word/numbering.xml` → {@link NumberingIndex}.
 *  4. Parse `word/comments.xml` → {@link CommentIndex}.
 *  5. Parse `word/footnotes.xml` → {@link FootnoteIndex}.
 *  6. Parse `word/endnotes.xml` → {@link EndnoteIndex}.
 *  7. Parse header/footer parts (detected via content types).
 *  8. Run {@link runDocxDiagnostics}.
 */
export function analyzeDocx(
  pkg: OoxmlPackage,
): { graph: DocumentGraph; diagnostics: Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];

  // ── 1. document.xml ─────────────────────────────────────────────────────────
  const docPart = pkg.parts.get("word/document.xml");
  const docXml = docPart !== undefined ? decodeBytes(docPart.data) : "";

  const {
    sections,
    styleUsages,
    numberingUsages,
    commentRefs,
    footnoteRefs,
    endnoteRefs,
    diagnostics: docDiags,
  } = parseDocumentXml(docXml, "word/document.xml");
  diagnostics.push(...docDiags);

  const document: DocumentPartInfo = {
    partPath: "word/document.xml",
    sections,
    styleUsages,
    numberingUsages,
    commentRefs,
    footnoteRefs,
    endnoteRefs,
  };

  // ── 2. styles.xml ────────────────────────────────────────────────────────────
  const stylesPart = pkg.parts.get("word/styles.xml");
  const { styles, diagnostics: stylesDiags } =
    stylesPart !== undefined
      ? parseStyles(decodeBytes(stylesPart.data), "word/styles.xml")
      : { styles: [], diagnostics: [] };
  diagnostics.push(...stylesDiags);

  const { index: styleIndex, diagnostics: styleIndexDiags } =
    StyleIndex.fromWithDiagnostics(styles, "word/styles.xml");
  diagnostics.push(...styleIndexDiags);

  // ── 3. numbering.xml ─────────────────────────────────────────────────────────
  const numberingPart = pkg.parts.get("word/numbering.xml");
  const { abstractNums, numInstances, diagnostics: numberingDiags } =
    numberingPart !== undefined
      ? parseNumbering(decodeBytes(numberingPart.data), "word/numbering.xml")
      : { abstractNums: [], numInstances: [], diagnostics: [] };
  diagnostics.push(...numberingDiags);

  const numberingIndex = NumberingIndex.from(abstractNums, numInstances);

  // ── 4. comments.xml ──────────────────────────────────────────────────────────
  const commentsPart = pkg.parts.get("word/comments.xml");
  const { comments, diagnostics: commentsDiags } =
    commentsPart !== undefined
      ? parseComments(decodeBytes(commentsPart.data), "word/comments.xml")
      : { comments: [], diagnostics: [] };
  diagnostics.push(...commentsDiags);

  const commentIndex = CommentIndex.from(comments);

  // ── 5. footnotes.xml ─────────────────────────────────────────────────────────
  const footnotesPart = pkg.parts.get("word/footnotes.xml");
  const { footnotes, diagnostics: footnotesDiags } =
    footnotesPart !== undefined
      ? parseFootnotes(decodeBytes(footnotesPart.data), "word/footnotes.xml")
      : { footnotes: [], diagnostics: [] };
  diagnostics.push(...footnotesDiags);

  const footnoteIndex = FootnoteIndex.from(footnotes);

  // ── 6. endnotes.xml ──────────────────────────────────────────────────────────
  const endnotesPart = pkg.parts.get("word/endnotes.xml");
  const { endnotes, diagnostics: endnotesDiags } =
    endnotesPart !== undefined
      ? parseEndnotes(decodeBytes(endnotesPart.data), "word/endnotes.xml")
      : { endnotes: [], diagnostics: [] };
  diagnostics.push(...endnotesDiags);

  const endnoteIndex = EndnoteIndex.from(endnotes);

  // ── 7. Headers / footers ──────────────────────────────────────────────────────
  const headerFooters: HeaderFooterInfo[] = [];
  for (const [absPath, ct] of Object.entries(pkg.contentTypes.overrides)) {
    if (ct !== CT_HEADER && ct !== CT_FOOTER) continue;
    // Content-type keys have a leading slash: "/word/header1.xml"
    const partPath = absPath.startsWith("/") ? absPath.slice(1) : absPath;
    const part = pkg.parts.get(partPath);
    if (part === undefined) continue;
    const { info, diagnostics: hfDiags } = parseHeaderFooter(
      decodeBytes(part.data),
      partPath,
    );
    diagnostics.push(...hfDiags);
    if (info !== undefined) headerFooters.push(info);
  }

  // ── 8. Assemble graph and run diagnostics ─────────────────────────────────────
  const graph: DocumentGraph = {
    document,
    styleIndex,
    numberingIndex,
    commentIndex,
    footnoteIndex,
    endnoteIndex,
    headerFooters,
  };

  diagnostics.push(...runDocxDiagnostics(graph));

  return { graph, diagnostics };
}
