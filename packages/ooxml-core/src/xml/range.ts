import type { XmlElement } from "./parse.js";

// ─── Range type ───────────────────────────────────────────────────────────────

/** LSP-compatible position range (0-based line and character offsets). */
export interface Range {
  start: { line: number; character: number };
  end: { line: number; character: number };
}

// ─── Token position helpers ───────────────────────────────────────────────────

/**
 * Minimal position shape required for range conversion.
 * Matches the Chevrotain IToken position fields.
 * All fields are optional because Chevrotain marks them optional on IToken.
 */
export interface TokenPosition {
  startLine?: number;
  endLine?: number;
  startColumn?: number;
  endColumn?: number;
}

/**
 * Converts a Chevrotain token position to a 0-based LSP-style Range.
 *
 * Chevrotain convention:
 *   - startLine / endLine are 1-based.
 *   - startColumn / endColumn are 1-based.
 *   - endColumn is the column of the LAST character (inclusive).
 *
 * LSP convention:
 *   - line and character are 0-based.
 *   - range end is exclusive (one past the last character).
 *
 * Conversion: start.character = startColumn - 1
 *             end.character   = endColumn        (1-based inclusive → 0-based exclusive)
 */
export function tokenRange(token: TokenPosition): Range {
  const startLine = (token.startLine ?? 1) - 1;
  const startChar = (token.startColumn ?? 1) - 1;
  const endLine = (token.endLine ?? token.startLine ?? 1) - 1;
  // endColumn (1-based inclusive) equals the 0-based exclusive end
  const endChar = token.endColumn ?? token.startColumn ?? 1;
  return {
    start: { line: startLine, character: startChar },
    end: { line: endLine, character: endChar },
  };
}

// ─── Element range helper ─────────────────────────────────────────────────────

/**
 * Converts an XMLElement's SourcePosition to a 0-based LSP-style Range.
 * SourcePosition mirrors Chevrotain conventions (1-based, endColumn inclusive).
 */
export function elementRange(el: XmlElement): Range {
  const pos = el.position;
  return {
    start: { line: pos.startLine - 1, character: pos.startColumn - 1 },
    end: { line: pos.endLine - 1, character: pos.endColumn },
  };
}
