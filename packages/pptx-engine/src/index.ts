export type {
  TextStyleSnapshot,
  PlaceholderInfo,
  ShapeRef,
  DrawingRef,
  ChartRef,
  DrawingIndex,
  ChartIndex,
  PresentationPartInfo,
  SlideInfo,
  SlideLayoutInfo,
  SlideMasterInfo,
  ThemeInfo,
  PresentationGraph,
} from "./types.js";

export { parsePresentation } from "./presentation/parser.js";
export type { ParsePresentationResult } from "./presentation/parser.js";

export { parseSlide } from "./slides/parser.js";
export type { ParseSlideResult } from "./slides/parser.js";

export { parseSlideLayout } from "./slide-layouts/parser.js";
export type { ParseSlideLayoutResult } from "./slide-layouts/parser.js";

export { parseSlideMaster } from "./slide-masters/parser.js";
export type { ParseSlideMasterResult } from "./slide-masters/parser.js";

export { parseTheme } from "./theme/parser.js";
export type { ParseThemeResult } from "./theme/parser.js";

export { buildPresentationGraph } from "./graph/builder.js";

export { buildDrawingIndex } from "./drawings/index.js";
export { buildChartIndex } from "./charts/index.js";

export {
  resolveThemeColorKey,
  resolveThemeColorFromScheme,
  resolveSlideThemeColor,
} from "./theme/colors.js";

export { InheritanceResolver } from "./inheritance/resolver.js";
export type {
  MissingLink,
  ResolvedChain,
  MatchedPlaceholder,
} from "./inheritance/resolver.js";

export { analyzePptx } from "./analyze.js";

export { runPptxDiagnostics } from "./diagnostics/run.js";
export { PPTX_DIAG_CODES } from "./diagnostics/codes.js";
export type { PptxDiagCode } from "./diagnostics/codes.js";

export { hoverThemeColor, hoverSlideInfo, hoverSlideChain, hoverPlaceholder } from "./hover/index.js";
export type { SlideHoverInfo } from "./hover/index.js";

export {
  definitionOfSlideLayout,
  definitionOfSlideMaster,
  definitionOfTheme,
  definitionOfThemeColorKey,
  definitionOfRelId,
} from "./definition/index.js";
export type { PartDefinition, RelDefinition } from "./definition/index.js";
