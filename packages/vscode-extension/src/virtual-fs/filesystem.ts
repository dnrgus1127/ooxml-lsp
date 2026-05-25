import * as vscode from "vscode";
import type { OoxmlExtensionState } from "../state.js";

const PATH_PATTERN = /^\/([^/]+)\/(.+)$/;

function parseOoxmlUri(
  uri: vscode.Uri,
): { packageId: string; partPath: string } | undefined {
  const m = PATH_PATTERN.exec(uri.path);
  if (m === null) return undefined;
  try {
    const packageId = Buffer.from(m[1]!, "base64url").toString();
    return { packageId, partPath: m[2]! };
  } catch {
    return undefined;
  }
}

/**
 * Read/write FileSystemProvider for ooxml-xlsx/-docx/-pptx schemes.
 * Backing store is the in-memory OoxmlExtensionState; writes update state
 * and emit a change event so VS Code refreshes any open editors.
 *
 * URI format: ooxml-{kind}:/{base64url(packageId)}/{partPath}
 */
export class OoxmlFileSystemProvider implements vscode.FileSystemProvider {
  private readonly _state: OoxmlExtensionState;
  private readonly _emitter =
    new vscode.EventEmitter<vscode.FileChangeEvent[]>();

  readonly onDidChangeFile = this._emitter.event;

  constructor(state: OoxmlExtensionState) {
    this._state = state;
  }

  watch(): vscode.Disposable {
    return new vscode.Disposable(() => {
      /* state is in-memory, nothing to unwatch */
    });
  }

  stat(uri: vscode.Uri): vscode.FileStat {
    const text = this._readText(uri);
    return {
      type: vscode.FileType.File,
      ctime: 0,
      mtime: Date.now(),
      size: Buffer.byteLength(text, "utf8"),
      permissions: undefined,
    };
  }

  readFile(uri: vscode.Uri): Uint8Array {
    return Buffer.from(this._readText(uri), "utf8");
  }

  writeFile(
    uri: vscode.Uri,
    content: Uint8Array,
    _options: { readonly create: boolean; readonly overwrite: boolean },
  ): void {
    const parsed = parseOoxmlUri(uri);
    if (parsed === undefined) throw vscode.FileSystemError.FileNotFound(uri);
    const entry = this._state.get(parsed.packageId);
    if (entry === undefined) throw vscode.FileSystemError.FileNotFound(uri);

    const text = Buffer.from(content).toString("utf8");
    entry.parts.set(parsed.partPath, text);
    this._emitter.fire([{ type: vscode.FileChangeType.Changed, uri }]);
  }

  readDirectory(): [string, vscode.FileType][] {
    return [];
  }

  createDirectory(uri: vscode.Uri): void {
    throw vscode.FileSystemError.NoPermissions(uri);
  }

  delete(uri: vscode.Uri): void {
    throw vscode.FileSystemError.NoPermissions(uri);
  }

  rename(oldUri: vscode.Uri): void {
    throw vscode.FileSystemError.NoPermissions(oldUri);
  }

  private _readText(uri: vscode.Uri): string {
    const parsed = parseOoxmlUri(uri);
    if (parsed === undefined) throw vscode.FileSystemError.FileNotFound(uri);
    const entry = this._state.get(parsed.packageId);
    if (entry === undefined) throw vscode.FileSystemError.FileNotFound(uri);
    const text = entry.parts.get(parsed.partPath);
    if (text === undefined) throw vscode.FileSystemError.FileNotFound(uri);
    return text;
  }
}
