import type { DiagnosticRange } from "@ooxml-tools/ooxml-core";

interface PathSegment {
  name: string;
  index: number;
}

/**
 * Parses an XPath like `/x:workbook[1]/x:sheets[1]/x:sheet[2]` into segments,
 * stripping namespace prefixes and capturing 1-based indices (defaulting to 1
 * when absent).
 */
function parseXPath(xpath: string): PathSegment[] {
  return xpath
    .split("/")
    .filter((s) => s.length > 0)
    .map((seg) => {
      const m = /^(?:[^:[\]]+:)?([^[\]]+)(?:\[(\d+)\])?$/.exec(seg);
      if (m === null) return { name: seg, index: 1 };
      return { name: m[1]!, index: Number(m[2] ?? "1") };
    });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function offsetToPosition(text: string, offset: number): {
  line: number;
  character: number;
} {
  let line = 0;
  let lineStart = 0;
  for (let i = 0; i < offset; i++) {
    if (text.charCodeAt(i) === 0x0a) {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, character: offset - lineStart };
}

/**
 * Returns a {start, end} range covering the open tag of the element pointed
 * to by `xpath` inside `partText`, or `undefined` if the element cannot be
 * located.
 *
 * Strategy: walks the xpath segments, using each `[idx]` as a 1-based
 * occurrence counter while restricting the search window to the substring
 * after the previous element's open tag. Namespace prefixes in either the
 * xpath or the document are ignored.
 */
export function locateXPath(
  partText: string,
  xpath: string,
): DiagnosticRange | undefined {
  const segments = parseXPath(xpath);
  if (segments.length === 0) return undefined;

  let searchFrom = 0;
  let lastTagStart = -1;
  let lastTagEnd = -1;

  for (const segment of segments) {
    const pattern = new RegExp(
      `<(?:[^:<>\\s/]+:)?${escapeRegExp(segment.name)}(?=[\\s/>])`,
      "g",
    );
    pattern.lastIndex = searchFrom;
    let count = 0;
    let match: RegExpExecArray | null = null;
    while ((match = pattern.exec(partText)) !== null) {
      count++;
      if (count === segment.index) break;
    }
    if (match === null) return undefined;

    lastTagStart = match.index;
    // Move search window past `<elementName` so subsequent segments search
    // only inside this element.
    const gtIdx = partText.indexOf(">", lastTagStart);
    if (gtIdx === -1) return undefined;
    lastTagEnd = gtIdx + 1;
    searchFrom = lastTagEnd;
  }

  if (lastTagStart < 0 || lastTagEnd < 0) return undefined;

  return {
    start: offsetToPosition(partText, lastTagStart),
    end: offsetToPosition(partText, lastTagEnd),
  };
}
