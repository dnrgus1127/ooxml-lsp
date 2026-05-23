import type { RelationshipGraph } from "@ooxml-tools/ooxml-core";

// ─── TextStyleSnapshot ────────────────────────────────────────────────────────

export interface TextStyleSnapshot {
  fontSize?: number;
  bold?: boolean;
  fontFamily?: string;
}

// ─── PlaceholderInfo ──────────────────────────────────────────────────────────

export interface PlaceholderInfo {
  /** Placeholder type: "title" | "body" | "ctrTitle" | "subTitle" | "dt" | "sldNum" | "ftr" | ... */
  type?: string;
  /** Placeholder index (0-based). Absent for the primary/title placeholder. */
  idx?: number;
  /** Which part of the inheritance chain declared this placeholder. */
  source: "slide" | "layout" | "master";
  textStyleSnapshot?: TextStyleSnapshot;
}

// ─── ShapeRef ─────────────────────────────────────────────────────────────────

export interface ShapeRef {
  /** Shape id from p:cNvPr@id */
  id?: number;
  /** Shape name from p:cNvPr@name */
  name?: string;
}

// ─── DrawingRef / ChartRef stubs ──────────────────────────────────────────────

export interface DrawingRef {
  partPath: string;
  sourceSlide: string;
  hostedShapes: number;
}

export interface ChartRef {
  partPath: string;
  sourceDrawing: string;
  seriesCount?: number;
  rangeRefs?: string[];
}

export type DrawingIndex = Map<string, DrawingRef>;
export type ChartIndex = Map<string, ChartRef>;

// ─── PresentationPartInfo ─────────────────────────────────────────────────────

export interface PresentationPartInfo {
  partPath: string;
  /** Ordered list of slide relationship IDs from sldIdLst */
  slideOrder: string[];
  slideSize?: { cx: number; cy: number };
  defaultTextStyle?: TextStyleSnapshot;
}

// ─── SlideInfo ────────────────────────────────────────────────────────────────

export interface SlideInfo {
  partPath: string;
  relationshipId: string;
  /** Resolved slideLayout part path */
  layoutPartPath: string;
  placeholders: PlaceholderInfo[];
  shapes: ShapeRef[];
}

// ─── SlideLayoutInfo ──────────────────────────────────────────────────────────

export interface SlideLayoutInfo {
  partPath: string;
  /** Layout type from p:sldLayout@type (e.g. "title", "obj", "twoObj", "blank") */
  type?: string;
  /** Resolved slideMaster part path */
  masterPartPath: string;
  placeholders: PlaceholderInfo[];
}

// ─── SlideMasterInfo ─────────────────────────────────────────────────────────

export interface SlideMasterInfo {
  partPath: string;
  /** Resolved theme part path */
  themePartPath: string;
  placeholders: PlaceholderInfo[];
}

// ─── ThemeInfo ────────────────────────────────────────────────────────────────

export interface ThemeInfo {
  partPath: string;
  /** Color scheme: key (e.g. "accent1") → hex string (e.g. "#4472C4") */
  clrScheme: Map<string, string>;
  fontScheme: { major: string; minor: string };
}

// ─── PresentationGraph ───────────────────────────────────────────────────────

export interface PresentationGraph {
  presentationPart: PresentationPartInfo;
  /** key: partPath */
  slides: Map<string, SlideInfo>;
  /** key: partPath */
  slideLayouts: Map<string, SlideLayoutInfo>;
  /** key: partPath */
  slideMasters: Map<string, SlideMasterInfo>;
  /** key: partPath */
  themes: Map<string, ThemeInfo>;
  drawings: DrawingIndex;
  charts: ChartIndex;
  relationships: RelationshipGraph;
}
