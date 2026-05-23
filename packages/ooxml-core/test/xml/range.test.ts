import { describe, expect, it } from "vitest";
import { parseXml } from "../../src/xml/parse.js";
import { elementRange } from "../../src/xml/range.js";

describe("elementRange", () => {
  it("single-line root element starts at line 0, character 0", () => {
    const { ast } = parseXml("<root/>");
    if (ast.rootElement === null) throw new Error("expected rootElement");
    const range = elementRange(ast.rootElement);
    expect(range.start.line).toBe(0);
    expect(range.start.character).toBe(0);
  });

  it("element on second line has line=1 (0-based) and correct indent character", () => {
    // XML: line 0 = "<root>", line 1 = "  <child/>", line 2 = "</root>"
    const xml = "<root>\n  <child/>\n</root>";
    const { ast } = parseXml(xml);
    if (ast.rootElement === null) throw new Error("expected rootElement");
    const child = ast.rootElement.subElements[0];
    if (!child) throw new Error("expected child element");
    const range = elementRange(child);
    // startLine=2 (1-based) → line=1 (0-based)
    expect(range.start.line).toBe(1);
    // startColumn=3 (1-based, 2-space indent) → character=2 (0-based)
    expect(range.start.character).toBe(2);
  });

  it("end position covers the full element token span", () => {
    const xml = "<root>\n  <child/>\n</root>";
    const { ast } = parseXml(xml);
    if (ast.rootElement === null) throw new Error("expected rootElement");
    const child = ast.rootElement.subElements[0];
    if (!child) throw new Error("expected child element");
    const range = elementRange(child);
    // <child/> is 8 chars, starts at col 3 → ends at col 10 (1-based)
    // LSP end character = endColumn (0-based exclusive)
    expect(range.end.line).toBe(1);
    expect(range.end.character).toBe(10);
  });
});
