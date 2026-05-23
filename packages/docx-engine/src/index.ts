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
