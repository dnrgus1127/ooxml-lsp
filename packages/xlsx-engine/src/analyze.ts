import type { Diagnostic, OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { WorkbookGraph } from "./types.js";
import { parseWorkbook } from "./workbook/parser.js";
import { parseWorksheet } from "./worksheet/parser.js";
import { parseSharedStrings } from "./shared-strings/index.js";
import { parseStyles } from "./styles/index.js";
import { buildDefinedNameIndex } from "./defined-names/index.js";
import { runXlsxDiagnostics } from "./diagnostics/run.js";

// ─── Decode helper ────────────────────────────────────────────────────────────

function decodeBytes(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let out = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)),
    );
  }
  return out;
}

// ─── analyzeWorkbook ──────────────────────────────────────────────────────────

/**
 * Assembles a {@link WorkbookGraph} from a loaded {@link OoxmlPackage} and
 * runs all xlsx semantic diagnostics against it.
 *
 * Steps:
 *  1. Parse `xl/workbook.xml` → sheets + definedNames.
 *  2. For each sheet with a resolved partPath, parse its worksheet XML.
 *  3. Parse `xl/sharedStrings.xml` if present.
 *  4. Parse `xl/styles.xml` if present.
 *  5. Build a {@link DefinedNameIndex}.
 *  6. Run {@link runXlsxDiagnostics}.
 */
export function analyzeWorkbook(
  pkg: OoxmlPackage,
): { graph: WorkbookGraph; diagnostics: Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];

  // ── 1. Workbook ─────────────────────────────────────────────────────────────
  const workbookBytes = pkg.parts.get("xl/workbook.xml");
  const workbookXml = workbookBytes !== undefined ? decodeBytes(workbookBytes.data) : "";

  const workbookRels = pkg.relationships.getBySource("xl/workbook.xml");
  const { sheets, definedNames, diagnostics: wbDiags } = parseWorkbook(
    workbookXml,
    workbookRels,
  );
  diagnostics.push(...wbDiags);

  // ── 2. Worksheets ───────────────────────────────────────────────────────────
  const worksheets: WorkbookGraph["worksheets"] = new Map();
  for (const sheet of sheets) {
    if (sheet.partPath === undefined) continue;
    const part = pkg.parts.get(sheet.partPath);
    if (part === undefined) continue;
    const { cells, dimension, diagnostics: wsDiags } = parseWorksheet(
      decodeBytes(part.data),
    );
    diagnostics.push(...wsDiags);
    worksheets.set(sheet.partPath, { cells, dimension });
  }

  // ── 3. Shared strings ────────────────────────────────────────────────────────
  const sstBytes = pkg.parts.get("xl/sharedStrings.xml");
  const sharedStrings =
    sstBytes !== undefined
      ? parseSharedStrings(decodeBytes(sstBytes.data))
      : { items: [] };

  // ── 4. Styles ────────────────────────────────────────────────────────────────
  const stylesBytes = pkg.parts.get("xl/styles.xml");
  const styles =
    stylesBytes !== undefined
      ? parseStyles(decodeBytes(stylesBytes.data))
      : { numFmts: {}, xfs: [] };

  // ── 5. Defined name index ────────────────────────────────────────────────────
  const { index: definedNameIndex } = buildDefinedNameIndex(definedNames);

  // ── 6. Assemble graph and run diagnostics ────────────────────────────────────
  const graph: WorkbookGraph = {
    sheets,
    definedNames,
    definedNameIndex,
    worksheets,
    sharedStrings,
    styles,
    relationships: pkg.relationships,
  };

  diagnostics.push(...runXlsxDiagnostics(graph));

  return { graph, diagnostics };
}
