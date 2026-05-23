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
