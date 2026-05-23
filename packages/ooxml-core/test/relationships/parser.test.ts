import { describe, expect, it } from "vitest";
import { parseRelationships } from "../../src/relationships/parser.js";

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.com" TargetMode="External"/>
</Relationships>`;

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("parseRelationships", () => {
  it("parses all Relationship elements with no diagnostics", () => {
    const { rels, diagnostics } = parseRelationships("/_rels/.rels", RELS_XML);
    expect(diagnostics).toHaveLength(0);
    expect(rels).toHaveLength(2);
  });

  it("parses Id, Type, and Target attributes", () => {
    const { rels } = parseRelationships("/_rels/.rels", RELS_XML);
    const r1 = rels[0];
    expect(r1?.id).toBe("rId1");
    expect(r1?.type).toBe(
      "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument",
    );
    expect(r1?.target).toBe("word/document.xml");
  });

  it("defaults TargetMode to Internal when attribute is absent", () => {
    const { rels } = parseRelationships("/_rels/.rels", RELS_XML);
    expect(rels[0]?.targetMode).toBe("Internal");
  });

  it("parses TargetMode=External correctly", () => {
    const { rels } = parseRelationships("/_rels/.rels", RELS_XML);
    expect(rels[1]?.targetMode).toBe("External");
    expect(rels[1]?.target).toBe("https://example.com");
  });

  it("returns OXML007 diagnostic for malformed XML", () => {
    const { diagnostics } = parseRelationships("/_rels/.rels", "not xml at all");
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(diagnostics[0]?.code).toBe("OXML007");
  });
});
