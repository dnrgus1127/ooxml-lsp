/** pptx-engine specific diagnostic codes. */
export const PPTX_DIAG_CODES = {
  /** A slide references a layout part that is missing from the package. */
  LAYOUT_MISSING: "PPTX001",
  /** A layout references a slide master part that is missing from the package. */
  MASTER_MISSING: "PPTX002",
  /** A slide master references a theme part that is missing from the package. */
  THEME_MISSING: "PPTX003",
} as const;

export type PptxDiagCode = (typeof PPTX_DIAG_CODES)[keyof typeof PPTX_DIAG_CODES];
