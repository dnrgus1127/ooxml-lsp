export type {
  DocumentGraph,
  DocumentPartInfo,
  StyleUsage,
  StyleType,
  StyleInfo,
  NumberingUsage,
  AbstractNumLevel,
  AbstractNum,
  LevelOverride,
  NumInstance,
  CommentRef,
  FootnoteRef,
  EndnoteRef,
  SectionInfo,
  CommentInfo,
  FootnoteInfo,
  EndnoteInfo,
  HeaderFooterKind,
  HeaderFooterInfo,
} from "./types.js";

export { parseDocumentXml } from "./document/parser.js";
export type { ParseDocumentXmlResult } from "./document/parser.js";

export { parseStyles } from "./styles/parser.js";
export type { ParseStylesResult } from "./styles/parser.js";

export { StyleIndex } from "./styles/index.js";
export type { StyleIndexWithDiagnostics } from "./styles/index.js";

export { parseNumbering } from "./numbering/parser.js";
export type { ParseNumberingResult } from "./numbering/parser.js";

export { NumberingIndex } from "./numbering/index.js";

export { parseComments } from "./comments/parser.js";
export type { ParseCommentsResult } from "./comments/parser.js";

export { parseFootnotes } from "./footnotes/parser.js";
export type { ParseFootnotesResult } from "./footnotes/parser.js";

export { parseEndnotes } from "./endnotes/parser.js";
export type { ParseEndnotesResult } from "./endnotes/parser.js";

export { parseHeaderFooter } from "./header-footer/parser.js";
export type { ParseHeaderFooterResult } from "./header-footer/parser.js";

export { CommentIndex, FootnoteIndex, EndnoteIndex } from "./notes/index.js";

export { DOCX_DIAG_CODES } from "./diagnostics/codes.js";
export type { DocxDiagCode } from "./diagnostics/codes.js";

export { analyzeDocx } from "./analyze.js";

export {
  hoverStyle,
  hoverComment,
  hoverFootnote,
  hoverEndnote,
} from "./hover/index.js";
export type { StyleHoverResult } from "./hover/index.js";

export {
  definitionOfStyle,
  definitionOfComment,
  definitionOfFootnote,
  definitionOfEndnote,
} from "./definition/index.js";
export type { PartDefinition } from "./definition/index.js";
