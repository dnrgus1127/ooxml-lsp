import type { PackageKind } from "@ooxml-tools/sdk";
import { virtualUriFor } from "@ooxml-tools/lsp-server";
import type { OoxmlExtensionState } from "../state.js";

// ─── TreeNode types ───────────────────────────────────────────────────────────

export interface PackageNode {
  type: "package";
  packageId: string;
  kind: PackageKind;
  label: string;
}

export interface FolderNode {
  type: "folder";
  packageId: string;
  kind: PackageKind;
  folder: string;
  label: string;
}

export interface PartNode {
  type: "part";
  packageId: string;
  kind: PackageKind;
  partPath: string;
  label: string;
}

export type TreeNode = PackageNode | FolderNode | PartNode;

// ─── Injectable vscode surface ────────────────────────────────────────────────

export interface ShowTextDocumentFn {
  (uri: { toString(): string }): Promise<unknown>;
}

export interface ParseUriFn {
  (uri: string): { toString(): string };
}

// ─── OoxmlPackageTreeProvider ─────────────────────────────────────────────────

/**
 * VS Code TreeDataProvider that displays the parts of all open OOXML packages.
 *
 * Tree structure:
 *   root
 *   └── PackageNode  (one per open package)
 *       └── FolderNode  (one per top-level folder)
 *           └── PartNode  (one per part)
 *
 * All vscode dependencies are injected so this class is unit-testable without
 * a real VS Code host.
 */
export class OoxmlPackageTreeProvider {
  private readonly _state: OoxmlExtensionState;
  private _onDidChangeTreeData?: (() => void) | undefined;

  constructor(state: OoxmlExtensionState) {
    this._state = state;
  }

  // Called by VS Code when the tree needs to refresh.
  onDidChangeTreeData?: {
    event(listener: () => void): { dispose(): void };
  };

  /** Notify VS Code that the tree data has changed. */
  refresh(): void {
    this._onDidChangeTreeData?.();
  }

  /** Returns the tree item for a given node (label for display). */
  getTreeItem(element: TreeNode): { label: string; collapsibleState: number } {
    return {
      label: element.label,
      // 1 = Collapsed, 2 = Expanded, 0 = None (leaf)
      collapsibleState: element.type === "part" ? 0 : 1,
    };
  }

  /** Returns children of a given node (or root nodes when element is undefined). */
  getChildren(element?: TreeNode): TreeNode[] {
    if (element === undefined) {
      return this._getRootNodes();
    }
    if (element.type === "package") {
      return this._getFolderNodes(element);
    }
    if (element.type === "folder") {
      return this._getPartNodes(element);
    }
    return [];
  }

  // ── Open a part in VS Code ──────────────────────────────────────────────────

  async openPart(
    node: PartNode,
    showTextDocument: ShowTextDocumentFn,
    parseUri: ParseUriFn,
  ): Promise<void> {
    const uri = virtualUriFor(node.kind, node.packageId, node.partPath);
    await showTextDocument(parseUri(uri));
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private _getRootNodes(): PackageNode[] {
    const nodes: PackageNode[] = [];
    for (const [packageId, pkg] of this._state.entries()) {
      const label = decodeURIComponent(packageId).split("/").pop() ?? packageId;
      nodes.push({ type: "package", packageId, kind: pkg.kind, label });
    }
    return nodes;
  }

  private _getFolderNodes(pkg: PackageNode): FolderNode[] {
    const entry = this._state.get(pkg.packageId);
    if (entry === undefined) return [];

    const folders = new Set<string>();
    for (const path of entry.parts.keys()) {
      const slash = path.indexOf("/");
      const folder = slash === -1 ? "" : path.slice(0, slash + 1);
      folders.add(folder);
    }

    return [...folders].sort().map((folder) => ({
      type: "folder" as const,
      packageId: pkg.packageId,
      kind: pkg.kind,
      folder,
      label: folder === "" ? "(root)" : folder,
    }));
  }

  private _getPartNodes(folder: FolderNode): PartNode[] {
    const entry = this._state.get(folder.packageId);
    if (entry === undefined) return [];

    const parts: PartNode[] = [];
    for (const path of entry.parts.keys()) {
      const slash = path.indexOf("/");
      const partFolder = slash === -1 ? "" : path.slice(0, slash + 1);
      if (partFolder !== folder.folder) continue;

      const label = path.slice(folder.folder.length);
      parts.push({
        type: "part",
        packageId: folder.packageId,
        kind: folder.kind,
        partPath: path,
        label,
      });
    }
    return parts.sort((a, b) => a.partPath.localeCompare(b.partPath));
  }
}
