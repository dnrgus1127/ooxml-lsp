import { describe, it, expect, beforeEach } from "vitest";
import { unzipSync } from "fflate";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { OoxmlWorkspace } from "../../src/workspace.js";
import { createCompletionProvider } from "../../src/providers/completion.js";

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

// ─── Tests ─────────────────────────────────────────────────────────────────────

describe("completion provider", () => {
  let workspace: OoxmlWorkspace;
  const PKG_ID = "completion-test-pkg";

  beforeEach(() => {
    workspace = new OoxmlWorkspace();
    const parts = extractParts(buildMinimalXlsx());
    workspace.loadPackage(PKG_ID, "xlsx", parts);
  });

  it("returns at least one completion item for a workbook.xml document", async () => {
    const onCompletion = createCompletionProvider(workspace);
    const result = await onCompletion({
      textDocument: {
        uri: `ooxml-xlsx://${PKG_ID}/xl/workbook.xml`,
      },
      position: { line: 1, character: 1 },
      context: { triggerKind: 1 },
    });

    expect(result).not.toBeNull();
    expect(Array.isArray(result)).toBe(true);
    expect((result as unknown[]).length).toBeGreaterThan(0);
  });

  it("returns items for xlsx-specific namespaces", async () => {
    const onCompletion = createCompletionProvider(workspace);
    const result = await onCompletion({
      textDocument: {
        uri: `ooxml-xlsx://${PKG_ID}/xl/workbook.xml`,
      },
      position: { line: 1, character: 5 },
      context: { triggerKind: 2, triggerCharacter: "<" },
    });

    const items = result as Array<{ label: string }>;
    // At least one item should reference an ooxml namespace or element
    const hasOoxmlItem = items.some(
      (item) =>
        item.label.includes("xmlns") ||
        item.label.includes("workbook") ||
        item.label.includes("spreadsheetml"),
    );
    expect(hasOoxmlItem).toBe(true);
  });

  it("returns null for unknown URI scheme", async () => {
    const onCompletion = createCompletionProvider(workspace);
    const result = await onCompletion({
      textDocument: { uri: "file:///some/file.xlsx" },
      position: { line: 0, character: 0 },
      context: { triggerKind: 1 },
    });
    expect(result).toBeNull();
  });
});
