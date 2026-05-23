import { describe, expect, it } from "vitest";
import { parseXml } from "../../src/xml/parse.js";

describe("parseXml", () => {
  it("parses valid XML with no lex or parse errors", () => {
    const result = parseXml('<root attr="val"><child/></root>');
    expect(result.lexErrors).toHaveLength(0);
    expect(result.parseErrors).toHaveLength(0);
    expect(result.ast.type).toBe("XMLDocument");
    expect(result.ast.rootElement).not.toBeNull();
  });

  it("returns non-empty parseErrors for malformed XML", () => {
    const result = parseXml("<root><unclosed>");
    expect(result.parseErrors.length).toBeGreaterThan(0);
  });

  it("captures default xmlns namespace in element namespaces map", () => {
    const result = parseXml(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
    );
    expect(result.lexErrors).toHaveLength(0);
    expect(result.parseErrors).toHaveLength(0);
    if (result.ast.rootElement === null) throw new Error("expected rootElement");
    const nsValues = Object.values(result.ast.rootElement.namespaces);
    expect(nsValues).toContain(
      "http://schemas.openxmlformats.org/package/2006/content-types",
    );
  });

  it("returns cst and ast from the same parse", () => {
    const result = parseXml("<doc/>");
    expect(result.cst).toBeDefined();
    expect(result.ast).toBeDefined();
    expect(result.ast.type).toBe("XMLDocument");
  });
});
