// ─── ContentTypeMap ───────────────────────────────────────────────────────────

/**
 * Mutable map of content types for an OPC package.
 * Implements the OPC content-type lookup algorithm:
 *   1. Override lookup by exact part path.
 *   2. Default lookup by file extension (case-insensitive).
 */
export class ContentTypeMap {
  /** Extension (lowercase, no leading dot) → content-type */
  readonly defaults: Record<string, string> = {};
  /** Absolute part path → content-type */
  readonly overrides: Record<string, string> = {};

  /** Register a Default entry. Extension is normalised to lowercase. */
  addDefault(extension: string, contentType: string): void {
    this.defaults[extension.toLowerCase().replace(/^\./, "")] = contentType;
  }

  /** Register an Override entry keyed by exact part path (e.g. "/word/document.xml"). */
  addOverride(partName: string, contentType: string): void {
    this.overrides[partName] = contentType;
  }

  /**
   * Look up the content-type for a given part path.
   * Override entries are checked first; falls back to the Default for the
   * file extension. Returns `undefined` when no match is found.
   */
  lookup(path: string): string | undefined {
    // 1. Override — exact path match
    const override = this.overrides[path];
    if (override !== undefined) return override;

    // 2. Default — extension fallback
    const lastDot = path.lastIndexOf(".");
    if (lastDot === -1) return undefined;
    const ext = path.slice(lastDot + 1).toLowerCase();
    return this.defaults[ext];
  }
}
