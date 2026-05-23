export type {
  DocumentGraph,
  DocumentPartInfo,
  StyleUsage,
  StyleType,
  NumberingUsage,
  CommentRef,
  FootnoteRef,
  EndnoteRef,
  SectionInfo,
} from "./types.js";

export { parseDocumentXml } from "./document/parser.js";
export type { ParseDocumentXmlResult } from "./document/parser.js";
