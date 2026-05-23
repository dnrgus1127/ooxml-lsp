import type { AbstractNum, AbstractNumLevel, NumInstance } from "../types.js";

// ─── NumberingIndex ───────────────────────────────────────────────────────────

/**
 * In-memory index for all numbering data from `word/numbering.xml`.
 *
 * - `abstractNums` — O(1) lookup of abstract num definitions by `abstractNumId`.
 * - `numInstances` — O(1) lookup of concrete num instances by `numId`.
 * - `resolve(numId, ilvl)` — returns the effective {@link AbstractNumLevel},
 *   applying any `startOverride` from `<w:lvlOverride>`.
 */
export class NumberingIndex {
  /** Abstract numbering definitions keyed by `abstractNumId`. */
  readonly abstractNums: Map<number, AbstractNum>;
  /** Concrete numbering instances keyed by `numId`. */
  readonly numInstances: Map<number, NumInstance>;

  private constructor(
    abstractNums: Map<number, AbstractNum>,
    numInstances: Map<number, NumInstance>,
  ) {
    this.abstractNums = abstractNums;
    this.numInstances = numInstances;
  }

  // ─── Factory ────────────────────────────────────────────────────────────────

  /**
   * Builds a {@link NumberingIndex} from parsed abstractNums and numInstances.
   */
  static from(
    abstractNums: AbstractNum[],
    numInstances: NumInstance[],
  ): NumberingIndex {
    const abstractNumMap = new Map<number, AbstractNum>();
    for (const an of abstractNums) {
      abstractNumMap.set(an.abstractNumId, an);
    }

    const numInstanceMap = new Map<number, NumInstance>();
    for (const ni of numInstances) {
      numInstanceMap.set(ni.numId, ni);
    }

    return new NumberingIndex(abstractNumMap, numInstanceMap);
  }

  // ─── resolve ────────────────────────────────────────────────────────────────

  /**
   * Resolves the effective level definition for a given `numId` and `ilvl`.
   *
   * Priority:
   * 1. Base level from the referenced `abstractNum`.
   * 2. `startOverride` from a matching `<w:lvlOverride>` (if present) overrides
   *    the `start` field.
   *
   * Returns `undefined` if the `numId` or `ilvl` cannot be resolved.
   */
  resolve(numId: number, ilvl = 0): AbstractNumLevel | undefined {
    const instance = this.numInstances.get(numId);
    if (instance === undefined) return undefined;

    const abstractNum = this.abstractNums.get(instance.abstractNumId);
    if (abstractNum === undefined) return undefined;

    const baseLevel = abstractNum.levels.find((l) => l.ilvl === ilvl);
    if (baseLevel === undefined) return undefined;

    // Apply startOverride if present for this ilvl
    const override = instance.levelOverrides.find((o) => o.ilvl === ilvl);
    if (override?.startOverride !== undefined) {
      return { ...baseLevel, start: override.startOverride };
    }

    return baseLevel;
  }
}
