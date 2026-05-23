export type {
  Diagnostic,
  DiagnosticPosition,
  DiagnosticRange,
  OoxmlPackage,
  OoxmlPart,
  PackageKind,
  Relationship,
  RelationshipTargetMode,
} from "./types.js";

export { DiagnosticSeverity } from "./types.js";

export { DIAG_CODES, createDiagnostic } from "./diagnostics.js";
export type { CreateDiagnosticInput, DiagCode } from "./diagnostics.js";

export { OpcReadError, readOpcPackage } from "./opc/reader.js";
export type { ReadOpcOptions, ReadOpcResult } from "./opc/reader.js";

export { detectKind } from "./detect.js";

export { loadPackage } from "./load.js";

export { ContentTypeMap } from "./content-types/index.js";
export { parseContentTypes } from "./content-types/index.js";
export type { ParseContentTypesResult } from "./content-types/index.js";

export { RelationshipGraph, parseRelationships } from "./relationships/index.js";
export type {
  ResolvedRelationship,
  ParseRelationshipsResult,
} from "./relationships/index.js";

export { parseXml, walkElements, tokenRange, elementRange } from "./xml/index.js";
export type {
  ParseXmlResult,
  XmlDocument,
  XmlElement,
  WalkVisitor,
  Range,
  TokenPosition,
} from "./xml/index.js";
