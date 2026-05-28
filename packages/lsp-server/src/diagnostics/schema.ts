import { loadSchemaRegistry, validateXmlEvents } from "@ooxml/core";
import type { ValidationOptions } from "@ooxml/core";
import { parseXmlToEventArray } from "@ooxml/parser";
import type { Diagnostic, OoxmlPackage, PackageKind } from "@ooxml-tools/ooxml-core";
import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";

const TEXT_DECODER = new TextDecoder();

const validationOptions: ValidationOptions = {
  allowWhitespace: true,
  strict: true,
  maxErrors: 100,
  includeWarnings: false,
};

const ignoredCodes = new Set([
  "NON_STANDARD_NAMESPACE",
  "UNKNOWN_NAMESPACE",
  "UNSUPPORTED_ALTERNATE_CONTENT",
]);

function documentTypeFor(kind: PackageKind): "spreadsheet" | "document" | "presentation" {
  switch (kind) {
    case "xlsx":
      return "spreadsheet";
    case "docx":
      return "document";
    case "pptx":
      return "presentation";
  }
}

function isSchemaValidationTarget(partPath: string): boolean {
  return (
    partPath.endsWith(".xml") &&
    partPath !== "[Content_Types].xml" &&
    !partPath.includes("/_rels/")
  );
}

export function runSchemaDiagnostics(pkg: OoxmlPackage): Diagnostic[] {
  const registry = loadSchemaRegistry(documentTypeFor(pkg.kind));
  const diagnostics: Diagnostic[] = [];

  for (const [partPath, part] of pkg.parts) {
    if (!isSchemaValidationTarget(partPath)) continue;

    const text = TEXT_DECODER.decode(part.data);
    try {
      const events = parseXmlToEventArray(text);
      const result = validateXmlEvents(registry, events, validationOptions);
      for (const error of result.errors) {
        if (ignoredCodes.has(error.code)) continue;
        diagnostics.push({
          severity: DiagnosticSeverity.error,
          code: error.code,
          message: error.message,
          source: "ooxml-schema",
          partPath,
        });
      }
    } catch (error) {
      diagnostics.push({
        severity: DiagnosticSeverity.error,
        code: "XML_PARSE_ERROR",
        message: error instanceof Error ? error.message : String(error),
        source: "ooxml-schema",
        partPath,
      });
    }
  }

  return diagnostics;
}
