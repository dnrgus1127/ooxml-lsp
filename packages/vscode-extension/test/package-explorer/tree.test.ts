import { describe, it, expect, vi, beforeEach } from "vitest";
import { OoxmlPackageTreeProvider } from "../../src/package-explorer/tree.ts";
import { OoxmlExtensionState } from "../../src/state.ts";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function seedState(
  state: OoxmlExtensionState,
  packageId: string,
  kind: "xlsx" | "docx" | "pptx",
  parts: Record<string, string>,
) {
  state.set(packageId, {
    kind,
    parts: new Map(Object.entries(parts)),
    originalUri: `file:///foo/${kind}.${kind}`,
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("OoxmlPackageTreeProvider", () => {
  let state: OoxmlExtensionState;
  let provider: OoxmlPackageTreeProvider;

  beforeEach(() => {
    state = new OoxmlExtensionState();
    provider = new OoxmlPackageTreeProvider(state);
  });

  // ── Root nodes ─────────────────────────────────────────────────────────────

  it("returns empty array when no packages are open", () => {
    expect(provider.getChildren(undefined)).toEqual([]);
  });

  it("returns one PackageNode per open package", () => {
    seedState(state, "pkg-001", "xlsx", {});
    seedState(state, "pkg-002", "docx", {});

    const roots = provider.getChildren(undefined);
    expect(roots).toHaveLength(2);
    expect(roots.every((n) => n.type === "package")).toBe(true);
  });

  it("PackageNode has the correct kind", () => {
    seedState(state, "pkg-xlsx", "xlsx", {});
    const [node] = provider.getChildren(undefined);
    expect(node?.type).toBe("package");
    if (node?.type === "package") {
      expect(node.kind).toBe("xlsx");
    }
  });

  // ── Folder nodes ───────────────────────────────────────────────────────────

  it("returns FolderNodes for each top-level folder in a package", () => {
    seedState(state, "pkg-001", "xlsx", {
      "xl/workbook.xml": "<wb/>",
      "xl/styles.xml": "<styles/>",
      "_rels/.rels": "<rels/>",
    });

    const [pkgNode] = provider.getChildren(undefined);
    expect(pkgNode?.type).toBe("package");

    const folders = provider.getChildren(pkgNode);
    const folderLabels = folders.map((n) => n.label).sort();
    expect(folderLabels).toContain("xl/");
    expect(folderLabels).toContain("_rels/");
  });

  it("returns a (root) folder node for parts at the root level", () => {
    seedState(state, "pkg-001", "xlsx", {
      "[Content_Types].xml": "<types/>",
      "xl/workbook.xml": "<wb/>",
    });

    const [pkgNode] = provider.getChildren(undefined);
    const folders = provider.getChildren(pkgNode);
    expect(folders.some((n) => n.label === "(root)")).toBe(true);
  });

  // ── Part nodes ─────────────────────────────────────────────────────────────

  it("returns PartNodes for all parts in a folder", () => {
    seedState(state, "pkg-001", "docx", {
      "word/document.xml": "<doc/>",
      "word/styles.xml": "<styles/>",
      "_rels/.rels": "<rels/>",
    });

    const [pkgNode] = provider.getChildren(undefined);
    const folders = provider.getChildren(pkgNode);
    const wordFolder = folders.find((n) => n.label === "word/");
    expect(wordFolder).toBeDefined();

    const parts = provider.getChildren(wordFolder);
    expect(parts.every((n) => n.type === "part")).toBe(true);
    const partPaths = parts.map((n) => (n.type === "part" ? n.partPath : ""));
    expect(partPaths).toContain("word/document.xml");
    expect(partPaths).toContain("word/styles.xml");
    expect(partPaths).not.toContain("_rels/.rels");
  });

  it("PartNode label is the filename without folder prefix", () => {
    seedState(state, "pkg-001", "pptx", {
      "ppt/presentation.xml": "<p/>",
    });

    const [pkgNode] = provider.getChildren(undefined);
    const [folder] = provider.getChildren(pkgNode);
    const [part] = provider.getChildren(folder);

    expect(part?.type).toBe("part");
    if (part?.type === "part") {
      expect(part.label).toBe("presentation.xml");
    }
  });

  it("returns empty array for PartNode children", () => {
    seedState(state, "pkg-001", "xlsx", { "xl/workbook.xml": "<wb/>" });

    const [pkgNode] = provider.getChildren(undefined);
    const [folder] = provider.getChildren(pkgNode);
    const [part] = provider.getChildren(folder);

    expect(provider.getChildren(part)).toEqual([]);
  });

  // ── openPart ───────────────────────────────────────────────────────────────

  it("openPart calls showTextDocument with a virtual URI containing packageId and partPath", async () => {
    seedState(state, "pkg-xlsx-001", "xlsx", { "xl/workbook.xml": "<wb/>" });

    const [pkgNode] = provider.getChildren(undefined);
    const [folder] = provider.getChildren(pkgNode);
    const [part] = provider.getChildren(folder);
    expect(part?.type).toBe("part");

    const showTextDocument = vi.fn().mockResolvedValue(undefined);
    const parseUri = (s: string) => ({ toString: () => s });

    await provider.openPart(
      part as Extract<typeof part, { type: "part" }>,
      showTextDocument,
      parseUri,
    );

    expect(showTextDocument).toHaveBeenCalledOnce();
    const calledUri = showTextDocument.mock.calls[0]![0];
    const uriStr = calledUri.toString();
    expect(uriStr).toContain("ooxml-xlsx://");
    expect(uriStr).toContain("pkg-xlsx-001");
    expect(uriStr).toContain("xl/workbook.xml");
  });
});
