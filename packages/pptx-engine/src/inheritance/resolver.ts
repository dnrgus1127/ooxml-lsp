import type {
  PresentationGraph,
  SlideInfo,
  SlideLayoutInfo,
  SlideMasterInfo,
  ThemeInfo,
  PlaceholderInfo,
} from "../types.js";

// ─── Result types ─────────────────────────────────────────────────────────────

/** A single missing reference in the inheritance chain. */
export interface MissingLink {
  /** Which step in the chain is broken. */
  step: "layout" | "master" | "theme";
  /** The part path that was referenced but not found in the graph. */
  partPath: string;
}

/** The full resolved inheritance chain for a slide. */
export interface ResolvedChain {
  slide: SlideInfo;
  /** Undefined if the slideLayout reference is broken. */
  layout: SlideLayoutInfo | undefined;
  /** Undefined if the slideMaster reference is broken (or layout is). */
  master: SlideMasterInfo | undefined;
  /** Undefined if the theme reference is broken (or master is). */
  theme: ThemeInfo | undefined;
  /** All missing links detected while resolving this chain (empty when fully resolved). */
  missingLinks: MissingLink[];
}

/** The matched placeholder from each level of the inheritance chain. */
export interface MatchedPlaceholder {
  /** Matching placeholder found in the slideLayout (undefined if absent). */
  layout: PlaceholderInfo | undefined;
  /** Matching placeholder found in the slideMaster (undefined if absent). */
  master: PlaceholderInfo | undefined;
}

// ─── InheritanceResolver ──────────────────────────────────────────────────────

/**
 * Resolves the slide → slideLayout → slideMaster → theme inheritance chain
 * and performs placeholder matching across chain levels.
 *
 * Operates on a pre-built {@link PresentationGraph}.
 */
export class InheritanceResolver {
  constructor(private readonly graph: PresentationGraph) {}

  /**
   * Resolves the full 4-level inheritance chain for a slide.
   *
   * @param slidePartPath  Part path of the slide (e.g. `"ppt/slides/slide1.xml"`).
   * @returns `undefined` when the slide is not found in the graph.
   *          Otherwise a {@link ResolvedChain} with any broken links recorded.
   */
  resolveSlideChain(slidePartPath: string): ResolvedChain | undefined {
    const slide = this.graph.slides.get(slidePartPath);
    if (slide === undefined) return undefined;

    const missingLinks: MissingLink[] = [];

    // ── Layout ──────────────────────────────────────────────────────────────
    const layout = this.graph.slideLayouts.get(slide.layoutPartPath);
    if (layout === undefined && slide.layoutPartPath !== "") {
      missingLinks.push({ step: "layout", partPath: slide.layoutPartPath });
    }

    // ── Master ──────────────────────────────────────────────────────────────
    let master: SlideMasterInfo | undefined;
    if (layout !== undefined) {
      master = this.graph.slideMasters.get(layout.masterPartPath);
      if (master === undefined && layout.masterPartPath !== "") {
        missingLinks.push({ step: "master", partPath: layout.masterPartPath });
      }
    }

    // ── Theme ────────────────────────────────────────────────────────────────
    let theme: ThemeInfo | undefined;
    if (master !== undefined) {
      theme = this.graph.themes.get(master.themePartPath);
      if (theme === undefined && master.themePartPath !== "") {
        missingLinks.push({ step: "theme", partPath: master.themePartPath });
      }
    }

    return { slide, layout, master, theme, missingLinks };
  }

  /**
   * Resolves a theme color key to a hex string by walking the inheritance chain.
   *
   * @param slidePartPath  Part path of the slide.
   * @param key            Color scheme key, e.g. `"accent1"`, `"dk1"`.
   * @returns The hex color string (e.g. `"#4472C4"`) or `undefined`.
   */
  resolveThemeColor(slidePartPath: string, key: string): string | undefined {
    return this.resolveSlideChain(slidePartPath)?.theme?.clrScheme.get(key);
  }

  /**
   * Finds the matching placeholder in the layout and master for a given
   * slide-level placeholder.
   *
   * Matching algorithm per placeholder:
   * 1. Layout: exact match on `(type, idx)` → type-only → idx-only
   * 2. Master: same algorithm as layout (used as fallback)
   *
   * @param slidePartPath  Part path of the slide.
   * @param ph             The slide-level placeholder to match.
   */
  matchPlaceholder(
    slidePartPath: string,
    ph: PlaceholderInfo,
  ): MatchedPlaceholder {
    const chain = this.resolveSlideChain(slidePartPath);
    if (chain === undefined) return { layout: undefined, master: undefined };

    const layout = chain.layout !== undefined
      ? findPlaceholder(chain.layout.placeholders, ph.type, ph.idx)
      : undefined;

    const master = chain.master !== undefined
      ? findPlaceholder(chain.master.placeholders, ph.type, ph.idx)
      : undefined;

    return { layout, master };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Finds the best matching placeholder from `candidates` for the given
 * `type` and `idx`.
 *
 * Priority:
 * 1. Exact: both `type` and `idx` match
 * 2. Type-only match
 * 3. Idx-only match
 */
function findPlaceholder(
  candidates: readonly PlaceholderInfo[],
  type: string | undefined,
  idx: number | undefined,
): PlaceholderInfo | undefined {
  // 1. Exact match (both type and idx present and matching)
  if (type !== undefined && idx !== undefined) {
    const exact = candidates.find((p) => p.type === type && p.idx === idx);
    if (exact !== undefined) return exact;
  }

  // 2. Type-only match
  if (type !== undefined) {
    const byType = candidates.find((p) => p.type === type);
    if (byType !== undefined) return byType;
  }

  // 3. Idx-only match
  if (idx !== undefined) {
    const byIdx = candidates.find((p) => p.idx === idx);
    if (byIdx !== undefined) return byIdx;
  }

  return undefined;
}
