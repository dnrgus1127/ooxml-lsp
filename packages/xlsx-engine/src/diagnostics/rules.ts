import { DiagnosticSeverity } from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type {
  CellInfo,
  DefinedName,
  SharedStringIndex,
  StyleIndex,
  WorksheetInfo,
} from "../types.js";
import { parseA1 } from "../formulas/parse-ref.js";
import { XLSX_DIAG_CODES } from "./codes.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SOURCE = "xlsx-engine";

function diag(
  code: string,
  message: string,
  partPath?: string,
): Diagnostic {
  return {
    severity: DiagnosticSeverity.error,
    code,
    message,
    source: SOURCE,
    ...(partPath !== undefined && { partPath }),
  };
}

// ─── Rule: workbookSheetRelMissing ────────────────────────────────────────────

/**
 * Emits XLSX001 for every sheet whose `r:id` had no matching relationship
 * (indicated by `partPath === undefined` after `parseWorkbook`).
 */
export function workbookSheetRelMissing(sheets: WorksheetInfo[]): Diagnostic[] {
  return sheets
    .filter((s) => s.partPath === undefined)
    .map((s) =>
      diag(
        XLSX_DIAG_CODES.WORKSHEET_MISSING,
        `Sheet "${s.name}" (r:id="${s.rId}") has no matching relationship`,
        "xl/workbook.xml",
      ),
    );
}

// ─── Rule: worksheetTargetMissing ─────────────────────────────────────────────

/**
 * Emits XLSX002 for every sheet whose resolved `partPath` is not present in
 * the `worksheets` map (i.e. the target file was not loaded / does not exist).
 */
export function worksheetTargetMissing(
  sheets: WorksheetInfo[],
  worksheets: Map<string, unknown>,
): Diagnostic[] {
  return sheets
    .filter((s) => s.partPath !== undefined && !worksheets.has(s.partPath))
    .map((s) =>
      diag(
        XLSX_DIAG_CODES.WORKSHEET_NOT_FOUND,
        `Worksheet part "${s.partPath ?? ""}" for sheet "${s.name}" is missing from the package`,
        "xl/workbook.xml",
      ),
    );
}

// ─── Rule: sharedStringIndexOutOfRange ───────────────────────────────────────

/**
 * Emits XLSX003 for every cell with type `"s"` whose integer value exceeds the
 * bounds of the shared-string table.
 */
export function sharedStringIndexOutOfRange(
  worksheets: Map<string, { cells: Map<string, CellInfo>; dimension: string | undefined }>,
  sharedStrings: SharedStringIndex,
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  const total = sharedStrings.items.length;
  for (const [partPath, ws] of worksheets) {
    for (const cell of ws.cells.values()) {
      if (cell.type !== "s") continue;
      const idx = cell.value !== undefined ? parseInt(cell.value, 10) : NaN;
      if (isNaN(idx) || idx < 0 || idx >= total) {
        diags.push(
          diag(
            XLSX_DIAG_CODES.SHARED_STRING_OUT_OF_RANGE,
            `Cell ${cell.ref}: shared-string index ${cell.value ?? "?"} is out of range (table has ${total} entries)`,
            partPath,
          ),
        );
      }
    }
  }
  return diags;
}

// ─── Rule: styleIndexOutOfRange ───────────────────────────────────────────────

/**
 * Emits XLSX004 for every cell whose style index exceeds the cellXfs table.
 */
export function styleIndexOutOfRange(
  worksheets: Map<string, { cells: Map<string, CellInfo>; dimension: string | undefined }>,
  styles: StyleIndex,
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  const total = styles.xfs.length;
  for (const [partPath, ws] of worksheets) {
    for (const cell of ws.cells.values()) {
      const idx = cell.styleIndex;
      if (idx === undefined) continue;
      if (idx >= total) {
        diags.push(
          diag(
            XLSX_DIAG_CODES.STYLE_INDEX_OUT_OF_RANGE,
            `Cell ${cell.ref}: style index ${idx} is out of range (table has ${total} entries)`,
            partPath,
          ),
        );
      }
    }
  }
  return diags;
}

// ─── Rule: duplicateDefinedName ───────────────────────────────────────────────

/**
 * Emits XLSX005 for every defined name that appears more than once
 * (case-sensitive comparison).
 */
export function duplicateDefinedName(definedNames: DefinedName[]): Diagnostic[] {
  const seen = new Map<string, number>();
  for (const dn of definedNames) {
    seen.set(dn.name, (seen.get(dn.name) ?? 0) + 1);
  }
  const diags: Diagnostic[] = [];
  for (const [name, count] of seen) {
    if (count > 1) {
      diags.push(
        diag(
          XLSX_DIAG_CODES.DUPLICATE_DEFINED_NAME,
          `Defined name "${name}" is declared ${count} times`,
          "xl/workbook.xml",
        ),
      );
    }
  }
  return diags;
}

// ─── Rule: dimensionMismatch ─────────────────────────────────────────────────

/**
 * Emits XLSX006 for every cell that lies outside the range declared by the
 * worksheet's `<dimension ref="…"/>` element.
 * No-ops when `dimension` is `undefined`.
 */
export function dimensionMismatch(
  partPath: string,
  cells: Map<string, CellInfo>,
  dimension: string | undefined,
): Diagnostic[] {
  if (dimension === undefined) return [];
  // Split "A1:C3" → ["A1", "C3"]
  const parts = dimension.split(":");
  const topLeft = parts[0];
  if (topLeft === undefined) return [];
  const bottomRight: string = parts[1] ?? topLeft;

  const start = parseA1(topLeft);
  const end = parseA1(bottomRight);
  if (start === undefined || end === undefined) return [];

  const diags: Diagnostic[] = [];
  for (const cell of cells.values()) {
    const pos = parseA1(cell.ref);
    if (pos === undefined) continue; // caught by invalidCellReference
    if (
      pos.col < start.col ||
      pos.col > end.col ||
      pos.row < start.row ||
      pos.row > end.row
    ) {
      diags.push(
        diag(
          XLSX_DIAG_CODES.DIMENSION_MISMATCH,
          `Cell ${cell.ref} is outside declared dimension "${dimension}"`,
          partPath,
        ),
      );
    }
  }
  return diags;
}

// ─── Rule: invalidCellReference ──────────────────────────────────────────────

/**
 * Emits XLSX007 for every cell whose `r` attribute cannot be parsed as a
 * valid A1-notation address.
 */
export function invalidCellReference(
  partPath: string,
  cells: Map<string, CellInfo>,
): Diagnostic[] {
  const diags: Diagnostic[] = [];
  for (const cell of cells.values()) {
    if (parseA1(cell.ref) === undefined) {
      diags.push(
        diag(
          XLSX_DIAG_CODES.INVALID_CELL_REF,
          `Cell reference "${cell.ref}" is not a valid A1-notation address`,
          partPath,
        ),
      );
    }
  }
  return diags;
}
