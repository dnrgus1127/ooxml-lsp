import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { WorkbookGraph } from "../types.js";
import {
  workbookSheetRelMissing,
  worksheetTargetMissing,
  sharedStringIndexOutOfRange,
  styleIndexOutOfRange,
  duplicateDefinedName,
  dimensionMismatch,
  invalidCellReference,
} from "./rules.js";

// ─── runXlsxDiagnostics ───────────────────────────────────────────────────────

/**
 * Runs all xlsx semantic diagnostic rules against a fully-assembled
 * {@link WorkbookGraph} and returns the combined list of {@link Diagnostic}s.
 *
 * Rules executed:
 *  1. `workbookSheetRelMissing`    – dangling r:id refs in workbook.xml
 *  2. `worksheetTargetMissing`     – resolved partPaths absent from worksheets map
 *  3. `sharedStringIndexOutOfRange`– sst table bounds
 *  4. `styleIndexOutOfRange`       – cellXfs table bounds
 *  5. `duplicateDefinedName`       – duplicate defined names
 *  6. `dimensionMismatch`          – cells outside declared <dimension>
 *  7. `invalidCellReference`       – non-A1 cell `r` attributes
 */
export function runXlsxDiagnostics(graph: WorkbookGraph): Diagnostic[] {
  const diags: Diagnostic[] = [];

  diags.push(...workbookSheetRelMissing(graph.sheets));
  diags.push(...worksheetTargetMissing(graph.sheets, graph.worksheets));
  diags.push(
    ...sharedStringIndexOutOfRange(graph.worksheets, graph.sharedStrings),
  );
  diags.push(...styleIndexOutOfRange(graph.worksheets, graph.styles));
  diags.push(...duplicateDefinedName(graph.definedNames));

  for (const [partPath, ws] of graph.worksheets) {
    diags.push(...dimensionMismatch(partPath, ws.cells, ws.dimension));
    diags.push(...invalidCellReference(partPath, ws.cells));
  }

  return diags;
}
