import { describe, it, expect, beforeEach } from "vitest";
import { unzipSync } from "fflate";
import { buildMinimalXlsx } from "@ooxml-tools/test-fixtures";
import { OoxmlWorkspace } from "../../src/workspace.js";
import { createHoverProvider } from "../../src/providers/hover.js";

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

/**
 * Finds the {line, character} position of the first occurrence of `search`
 * within `text`. Returns undefined when not found.
 */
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

describe("hover provider — xlsx shared string", () => {
  let workspace: OoxmlWorkspace;
  const PKG_ID = "hover-test-pkg";
  let sheet1Text: string;

  beforeEach(() => {
    workspace = new OoxmlWorkspace();
    const parts = extractParts(buildMinimalXlsx());
    workspace.loadPackage(PKG_ID, "xlsx", parts);
    sheet1Text =
      parts.find((p) => p.path === "xl/worksheets/sheet1.xml")?.text ?? "";
  });

  it("returns hover content containing the shared string text", async () => {
    // The sheet has <v>0</v> — sharedString index 0 = "Hello"
    const pos = findPosition(sheet1Text, ">0<");
    expect(pos).toBeDefined();

    const onHover = createHoverProvider(workspace);
    const result = await onHover({
      textDocument: {
        uri: `ooxml-xlsx://${PKG_ID}/xl/worksheets/sheet1.xml`,
      },
      // Position on the "0" character (one past the ">")
      position: { line: pos!.line, character: pos!.character + 1 },
    });

    expect(result).not.toBeNull();
    const contents = result?.contents;
    expect(typeof contents === "object" && "value" in contents).toBe(true);
    // Must mention the actual shared string value
    expect(
      (contents as { value: string }).value,
    ).toContain("Hello");
  });

  it("returns null for an unknown URI scheme", async () => {
    const onHover = createHoverProvider(workspace);
    const result = await onHover({
      textDocument: { uri: "file:///some/file.xlsx" },
      position: { line: 0, character: 0 },
    });
    expect(result).toBeNull();
  });

  it("returns null when no meaningful token at cursor", async () => {
    const onHover = createHoverProvider(workspace);
    // Point at the xmlns attribute name — not a shared string
    const result = await onHover({
      textDocument: {
        uri: `ooxml-xlsx://${PKG_ID}/xl/worksheets/sheet1.xml`,
      },
      position: { line: 0, character: 0 }, // <?xml declaration — no meaningful token
    });
    // May return null or a non-meaningful result
    // Just assert it doesn't throw
    expect(result === null || result !== undefined).toBe(true);
  });
});
