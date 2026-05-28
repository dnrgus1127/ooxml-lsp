import {
  createDiagnostic,
  DiagnosticSeverity,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { MsValidationErrorInfo } from "./protocol.js";

// Maps a single MsValidationErrorInfo to an SDK Diagnostic.
export function normalizeError(info: MsValidationErrorInfo): Diagnostic {
  const severity =
    info.severity === "error"
      ? DiagnosticSeverity.error
      : DiagnosticSeverity.warning;

  // partUri from .NET has a leading slash; strip it to match OoxmlPart.path convention.
  const partPath = info.partUri.replace(/^\/+/, "");

  // .NET reports 1-based line/column; LSP uses 0-based. The current .NET
  // side hardcodes (1, 1) as a sentinel when the SDK doesn't expose real
  // position info — in that case we'd rather drop the range and rely on
  // xpath-based location lookup downstream than pin every diagnostic to
  // line 1.
  const hasPosition =
    info.line !== undefined && info.column !== undefined;
  const isSentinelPosition = info.line === 1 && info.column === 1;
  const emitRange = hasPosition && !isSentinelPosition;

  return createDiagnostic({
    severity,
    code: info.code,
    message: info.message,
    source: "ms-validator",
    ...(partPath.length > 0 && { partPath }),
    ...(emitRange && {
      range: {
        start: { line: (info.line ?? 1) - 1, character: (info.column ?? 1) - 1 },
        end: { line: (info.line ?? 1) - 1, character: (info.column ?? 1) - 1 },
      },
    }),
    ...(info.xpath !== undefined &&
      info.xpath.length > 0 && { xpath: info.xpath }),
  });
}
