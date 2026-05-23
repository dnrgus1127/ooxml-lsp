import { ContentTypeMap } from "./content-types/map.js";
import { parseContentTypes } from "./content-types/parser.js";
import { createDiagnostic, DIAG_CODES } from "./diagnostics.js";
import { detectKind } from "./detect.js";
import { readOpcPackage } from "./opc/reader.js";
import { RelationshipGraph } from "./relationships/graph.js";
import { parseRelationships } from "./relationships/parser.js";
import type { Diagnostic, OoxmlPackage, OoxmlPart, PackageKind } from "./types.js";
import { DiagnosticSeverity } from "./types.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Decode a UTF-8 Uint8Array to string in fixed-size chunks to avoid
 * call-stack overflow from spread arguments.  Works correctly for
 * ASCII-only XML; non-ASCII code-points in multi-byte sequences are
 * decoded as individual byte values (sufficient for part-path / tag parsing).
 */
function decodeBytes(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let out = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)));
  }
  return out;
}

/**
 * Convert a `.rels` part path to the source part it describes.
 *
 * Examples:
 * - `_rels/.rels`                  → `""`          (package root)
 * - `xl/_rels/workbook.xml.rels`   → `"xl/workbook.xml"`
 * - `word/_rels/document.xml.rels` → `"word/document.xml"`
 */
function relsPathToSourcePart(relsPath: string): string {
  // Pattern: {dir}/_rels/{file}.rels → {dir}{file}
  const match = relsPath.match(/^((?:[^/]+\/)*)_rels\/(.+)\.rels$/);
  if (!match) return "";
  const dir = match[1] ?? "";   // e.g. "xl/"
  const file = match[2] ?? "";  // e.g. "workbook.xml"  OR  "." for root
  if (file === ".") return "";  // _rels/.rels → package root
  return dir + file;            // "xl/workbook.xml"
}

// ─── loadPackage ──────────────────────────────────────────────────────────────

/**
 * Top-level loader: reads an OPC/OOXML ZIP package and assembles an
 * {@link OoxmlPackage} together with any accumulated {@link Diagnostic}s.
 *
 * Pipeline:
 *  1. Decompress and validate the ZIP (ZIP-slip + bomb guards).
 *  2. Parse `[Content_Types].xml` → {@link ContentTypeMap}.
 *  3. Parse every `*.rels` part → relationships record.
 *  4. Auto-detect the package kind with {@link detectKind}.
 *  5. Assemble and return the {@link OoxmlPackage}.
 */
export async function loadPackage(
  input: ArrayBuffer | Uint8Array,
): Promise<{ pkg: OoxmlPackage; diagnostics: Diagnostic[] }> {
  const diagnostics: Diagnostic[] = [];

  // ── Step 1: OPC ZIP read ────────────────────────────────────────────────
  const { parts: rawParts } = readOpcPackage(input);

  // ── Step 2: [Content_Types].xml ─────────────────────────────────────────
  let contentTypes: ContentTypeMap;
  const ctBytes = rawParts.get("[Content_Types].xml");
  if (ctBytes !== undefined) {
    const { map, diagnostics: ctDiags } = parseContentTypes(decodeBytes(ctBytes));
    contentTypes = map;
    diagnostics.push(...ctDiags);
  } else {
    contentTypes = new ContentTypeMap();
    diagnostics.push(
      createDiagnostic({
        severity: DiagnosticSeverity.error,
        code: DIAG_CODES.MISSING_REQUIRED_PART,
        message: "Package is missing required [Content_Types].xml",
      }),
    );
  }

  // ── Step 3: .rels files → RelationshipGraph (class) ─────────────────────
  const relationships = new RelationshipGraph();
  for (const [partPath, bytes] of rawParts) {
    // Identify .rels parts by path pattern
    if (!partPath.includes("_rels/") || !partPath.endsWith(".rels")) continue;
    const sourcePart = relsPathToSourcePart(partPath);
    const { rels, diagnostics: relsDiags } = parseRelationships(
      partPath,
      decodeBytes(bytes),
    );
    const dupDiags = relationships.addRelationships(sourcePart, rels);
    diagnostics.push(...relsDiags, ...dupDiags);
  }

  // ── Step 4: detect kind ──────────────────────────────────────────────────
  const detectedKind = detectKind(rawParts, contentTypes);
  let kind: PackageKind;
  if (detectedKind === undefined) {
    diagnostics.push(
      createDiagnostic({
        severity: DiagnosticSeverity.warning,
        code: DIAG_CODES.MISSING_REQUIRED_PART,
        message:
          "Cannot determine OOXML package kind; no known root part or content type found",
      }),
    );
    kind = "xlsx"; // best-effort fallback
  } else {
    kind = detectedKind;
  }

  // ── Step 5: assemble OoxmlPackage ───────────────────────────────────────
  const parts = new Map<string, OoxmlPart>();
  for (const [path, data] of rawParts) {
    parts.set(path, { path, data });
  }

  const pkg: OoxmlPackage = {
    kind,
    parts,
    contentTypes,
    relationships,
  };

  return { pkg, diagnostics };
}
