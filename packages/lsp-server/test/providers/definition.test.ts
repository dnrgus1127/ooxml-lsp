import { describe, it, expect, beforeEach } from "vitest";
import { unzipSync } from "fflate";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { OoxmlWorkspace } from "../../src/workspace.js";
import { createDefinitionProvider } from "../../src/providers/definition.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractParts(buf: ArrayBuffer) {
  const files = unzipSync(new Uint8Array(buf));
  const decoder = new TextDecoder();
  return Object.entries(files).map(([path, data]) => ({
    path,
    contentType: "application/xml",
    text: decoder.decode(data),
  }));
}

function findPosition(
  text: string,
  search: string,
): { line: number; character: number } | undefined {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const col = lines[i]!.indexOf(search);
    if (col >= 0) return { line: i, character: col };
  }
  return undefined;
}

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe("definition provider — xlsx relId", () => {
  let workspace: OoxmlWorkspace;
  const PKG_ID = "def-test-pkg";
  let workbookText: string;

  beforeEach(() => {
    workspace = new OoxmlWorkspace();
    const parts = extractParts(buildMinimalXlsx());
    workspace.loadPackage(PKG_ID, "xlsx", parts);
    workbookText =
      parts.find((p) => p.path === "xl/workbook.xml")?.text ?? "";
  });

  it("resolves rId1 in workbook.xml to the worksheet part", async () => {
    // workbook.xml has r:id="rId1" pointing to xl/worksheets/sheet1.xml
    const pos = findPosition(workbookText, "rId1");
    expect(pos).toBeDefined();

    const onDefinition = createDefinitionProvider(workspace);
    const result = await onDefinition({
      textDocument: {
        uri: `ooxml-xlsx://${PKG_ID}/xl/workbook.xml`,
      },
      position: pos!,
    });

    expect(result).not.toBeNull();
    expect(Array.isArray(result)).toBe(true);
    const locations = result as Array<{ uri: string; range: unknown }>;
    expect(locations.length).toBeGreaterThan(0);
    // The target URI must reference the worksheet part
    expect(locations[0]!.uri).toContain("xl/worksheets/sheet1.xml");
  });

  it("returns null for an unresolvable token", async () => {
    const onDefinition = createDefinitionProvider(workspace);
    const result = await onDefinition({
      textDocument: {
        uri: `ooxml-xlsx://${PKG_ID}/xl/workbook.xml`,
      },
      // Position on the XML declaration — no token to resolve
      position: { line: 0, character: 3 },
    });
    // null or empty array are both acceptable
    expect(result === null || (Array.isArray(result) && result.length === 0)).toBe(true);
  });
});
