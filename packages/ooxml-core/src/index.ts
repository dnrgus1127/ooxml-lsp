export type {
  ContentTypeMap,
  Diagnostic,
  DiagnosticPosition,
  DiagnosticRange,
  OoxmlPackage,
  OoxmlPart,
  PackageKind,
  Relationship,
  RelationshipGraph,
  RelationshipTargetMode,
} from "./types.js";

export { DiagnosticSeverity } from "./types.js";

export { DIAG_CODES, createDiagnostic } from "./diagnostics.js";
export type { CreateDiagnosticInput, DiagCode } from "./diagnostics.js";

export { OpcReadError, readOpcPackage } from "./opc/reader.js";
export type { ReadOpcOptions, ReadOpcResult } from "./opc/reader.js";

export { parseXml, walkElements, tokenRange, elementRange } from "./xml/index.js";
export type {
  ParseXmlResult,
  XmlDocument,
  XmlElement,
  WalkVisitor,
  Range,
  TokenPosition,
} from "./xml/index.js";
