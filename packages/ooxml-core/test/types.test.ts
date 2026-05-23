import { describe, expect, it } from "vitest";
import { DiagnosticSeverity, RelationshipGraph } from "../src/index.js";
import type {
  ContentTypeMap,
  Diagnostic,
  OoxmlPackage,
  OoxmlPart,
  PackageKind,
  Relationship,
} from "../src/index.js";

// ─── Runtime export checks ────────────────────────────────────────────────────

describe("DiagnosticSeverity enum", () => {
  it("exports error/warning/info/hint as numeric values", () => {
    expect(DiagnosticSeverity.error).toBeDefined();
    expect(DiagnosticSeverity.warning).toBeDefined();
    expect(DiagnosticSeverity.info).toBeDefined();
    expect(DiagnosticSeverity.hint).toBeDefined();
  });

  it("has distinct numeric values", () => {
    const values = [
      DiagnosticSeverity.error,
      DiagnosticSeverity.warning,
      DiagnosticSeverity.info,
      DiagnosticSeverity.hint,
    ];
    const unique = new Set(values);
    expect(unique.size).toBe(4);
  });

  it("error has lower numeric value than warning (higher severity = lower number)", () => {
    expect(DiagnosticSeverity.error).toBeLessThan(DiagnosticSeverity.warning);
    expect(DiagnosticSeverity.warning).toBeLessThan(DiagnosticSeverity.info);
    expect(DiagnosticSeverity.info).toBeLessThan(DiagnosticSeverity.hint);
  });
});

// ─── Compile-time shape checks (type assertions) ─────────────────────────────

describe("type shapes", () => {
  it("PackageKind covers xlsx, docx, pptx", () => {
    const kinds: PackageKind[] = ["xlsx", "docx", "pptx"];
    expect(kinds).toHaveLength(3);
  });

  it("OoxmlPart has path and data", () => {
    const part: OoxmlPart = {
      path: "/word/document.xml",
      data: new Uint8Array([0x3c, 0x3e]),
    };
    expect(part.path).toBe("/word/document.xml");
    expect(part.data).toBeInstanceOf(Uint8Array);
  });

  it("Relationship has required fields", () => {
    const rel: Relationship = {
      id: "rId1",
      type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument",
      target: "word/document.xml",
      targetMode: "Internal",
    };
    expect(rel.id).toBe("rId1");
    expect(rel.targetMode).toBe("Internal");
  });

  it("ContentTypeMap has defaults and overrides", () => {
    const map: ContentTypeMap = {
      defaults: { rels: "application/vnd.openxmlformats-package.relationships+xml" },
      overrides: { "/word/document.xml": "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml" },
    };
    expect(map.defaults["rels"]).toBeDefined();
    expect(map.overrides["/word/document.xml"]).toBeDefined();
  });

  it("RelationshipGraph class supports addRelationships and getBySource", () => {
    const rel: Relationship = {
      id: "rId1",
      type: "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument",
      target: "word/document.xml",
      targetMode: "Internal",
    };
    const graph = new RelationshipGraph();
    graph.addRelationships("", [rel]);
    const result = graph.getBySource("");
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("rId1");
    expect(result[0]?.resolvedTarget).toBe("word/document.xml");
  });

  it("OoxmlPackage has kind, parts, contentTypes, relationships", () => {
    const graph = new RelationshipGraph();
    const pkg: OoxmlPackage = {
      kind: "docx",
      parts: new Map(),
      contentTypes: { defaults: {}, overrides: {} },
      relationships: graph,
    };
    expect(pkg.kind).toBe("docx");
    expect(pkg.parts).toBeInstanceOf(Map);
    expect(pkg.relationships).toBeInstanceOf(RelationshipGraph);
  });

  it("Diagnostic has all required fields", () => {
    const diag: Diagnostic = {
      severity: DiagnosticSeverity.error,
      code: "OXML001",
      message: "Missing relationship target",
      source: "ooxml-core",
    };
    expect(diag.code).toBe("OXML001");
    expect(diag.severity).toBe(DiagnosticSeverity.error);
  });

  it("Diagnostic supports optional partPath and range", () => {
    const diag: Diagnostic = {
      severity: DiagnosticSeverity.warning,
      code: "OXML002",
      message: "Unknown style",
      source: "ooxml-core",
      partPath: "/word/document.xml",
      range: { start: { line: 10, character: 5 }, end: { line: 10, character: 20 } },
    };
    expect(diag.partPath).toBe("/word/document.xml");
    expect(diag.range?.start.line).toBe(10);
  });
});
