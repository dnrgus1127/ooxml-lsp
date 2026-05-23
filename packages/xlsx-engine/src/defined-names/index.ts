import type { DefinedName, FormulaReference } from "../types.js";
import { extractReferences } from "../formulas/refs.js";

// ─── DefinedNameIndex ─────────────────────────────────────────────────────────

/**
 * O(1) name-keyed lookup index for workbook defined names.
 *
 * Build via the static factory {@link DefinedNameIndex.from}.
 */
export class DefinedNameIndex {
  /** Map from name → DefinedName (case-sensitive). */
  readonly byName: Map<string, DefinedName>;

  private constructor(byName: Map<string, DefinedName>) {
    this.byName = byName;
  }

  /** Creates a DefinedNameIndex from the array returned by parseWorkbook. */
  static from(names: DefinedName[]): DefinedNameIndex {
    const byName = new Map<string, DefinedName>();
    for (const dn of names) {
      byName.set(dn.name, dn);
    }
    return new DefinedNameIndex(byName);
  }

  /** Returns the DefinedName for the given name, or `undefined` if not found. */
  get(name: string): DefinedName | undefined {
    return this.byName.get(name);
  }
}

// ─── buildDefinedNameIndex ────────────────────────────────────────────────────

/**
 * Builds a {@link DefinedNameIndex} from the `definedNames` array returned by
 * {@link parseWorkbook}, and also extracts all cell/range references found in
 * each `refersTo` expression for downstream diagnostics / hover context.
 */
export function buildDefinedNameIndex(definedNames: DefinedName[]): {
  index: DefinedNameIndex;
  refs: FormulaReference[];
} {
  const index = DefinedNameIndex.from(definedNames);
  const refs: FormulaReference[] = [];
  for (const dn of definedNames) {
    refs.push(...extractReferences(dn.refersTo));
  }
  return { index, refs };
}
