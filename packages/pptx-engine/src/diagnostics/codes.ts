/** pptx-engine specific diagnostic codes. */
export const PPTX_DIAG_CODES = {
  /** A slide references a layout part that is missing from the package. */
  LAYOUT_MISSING: "PPTX001",
  /** A layout references a slide master part that is missing from the package. */
  MASTER_MISSING: "PPTX002",
  /** A slide master references a theme part that is missing from the package. */
  THEME_MISSING: "PPTX003",
  /** A slide listed in sldIdLst has no corresponding slide part in the graph. */
  SLD_ID_LST_MISMATCH: "PPTX004",
  /** A slide has two or more placeholders sharing the same idx value. */
  DUPLICATE_PLACEHOLDER_IDX: "PPTX005",
  /** A theme part is missing one or more required color scheme entries. */
  THEME_COLOR_MISSING: "PPTX006",
  /** A slide or drawing references a drawing/chart part that is missing from the package. */
  DRAWING_CHART_REL_MISSING: "PPTX007",
  /** A slide placeholder has a type not matched by any placeholder in its layout or master. */
  PLACEHOLDER_TYPE_MISMATCH: "PPTX008",
} as const;

export type PptxDiagCode = (typeof PPTX_DIAG_CODES)[keyof typeof PPTX_DIAG_CODES];
