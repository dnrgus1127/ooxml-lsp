import type {
  DefinitionParams,
  Location,
} from "vscode-languageserver/node.js";
import type { OoxmlWorkspace } from "../workspace.js";
import {
  getKindForVirtualUri,
  parsePackageIdAndPath,
  virtualUriFor,
} from "../dispatcher.js";
import {
  definitionOfXlsxRelId,
  definitionOfSharedString,
  definitionOfDocxStyle,
  definitionOfComment as definitionOfDocxComment,
  definitionOfPptxRelId,
} from "@ooxml-tools/sdk";

// ─── Token extraction (shared with hover provider) ────────────────────────────

function isWordChar(ch: string): boolean {
  return /[\w.-]/.test(ch);
}

function extractTokenAtPosition(
  text: string,
  line: number,
  character: number,
): string | undefined {
  const lines = text.split("\n");
  const lineText = lines[line];
  if (lineText === undefined) return undefined;

  let start = character;
  let end = character;
  while (start > 0 && isWordChar(lineText[start - 1]!)) start--;
  while (end < lineText.length && isWordChar(lineText[end]!)) end++;

  if (start >= end) return undefined;
  const token = lineText.slice(start, end);
  return token.length > 0 ? token : undefined;
}

// ─── Sentinel range ───────────────────────────────────────────────────────────

const ZERO_RANGE: Location["range"] = {
  start: { line: 0, character: 0 },
  end: { line: 0, character: 0 },
};

// ─── createDefinitionProvider ─────────────────────────────────────────────────

export type DefinitionHandler = (
  params: DefinitionParams,
) => Promise<Location[] | null>;

/**
 * Factory for the LSP `textDocument/definition` handler.
 *
 * Token heuristics (kind=xlsx):
 * - `rId\d+` → resolve via relationship graph → target part URI
 * - pure integer → treat as shared-string index → sharedStrings.xml URI
 *
 * All returned Locations use a zero-range `{0:0, 0:0}` since we don't
 * track intra-part offsets at this stage.
 */
export function createDefinitionProvider(
  workspace: OoxmlWorkspace,
): DefinitionHandler {
  return async function onDefinition(
    params: DefinitionParams,
  ): Promise<Location[] | null> {
    const kind = getKindForVirtualUri(params.textDocument.uri);
    if (kind === undefined) return null;

    const { packageId, partPath } = parsePackageIdAndPath(
      params.textDocument.uri,
    );
    const entry = workspace.getEntry(packageId);
    if (entry === undefined) return null;

    const partData = entry.pkg.parts.get(partPath);
    if (partData === undefined) return null;

    const text = new TextDecoder().decode(partData.data);
    const token = extractTokenAtPosition(
      text,
      params.position.line,
      params.position.character,
    );
    if (token === undefined) return null;

    const analysis = entry.analysis;
    let targetPartPath: string | undefined;

    if (analysis.kind === "xlsx") {
      const graph = analysis.graph;
      if (/^rId\d+$/i.test(token)) {
        const def = definitionOfXlsxRelId(graph, partPath, token);
        targetPartPath = def?.targetPart;
      } else if (/^\d+$/.test(token)) {
        const idx = parseInt(token, 10);
        if (graph.sharedStrings.items[idx] !== undefined) {
          targetPartPath = definitionOfSharedString(graph, idx).partPath;
        }
      }
    } else if (analysis.kind === "docx") {
      const graph = analysis.graph;
      if (/^[A-Za-z]/.test(token)) {
        const def = definitionOfDocxStyle(graph, token);
        targetPartPath = def?.partPath;
      } else if (/^\d+$/.test(token)) {
        const id = parseInt(token, 10);
        const def = definitionOfDocxComment(graph, id);
        targetPartPath = def?.partPath;
      }
    } else if (analysis.kind === "pptx") {
      const graph = analysis.graph;
      if (/^rId\d+$/i.test(token)) {
        const def = definitionOfPptxRelId(graph, partPath, token);
        targetPartPath = def?.targetPart;
      }
    }

    if (targetPartPath === undefined) return null;

    const targetUri = virtualUriFor(
      kind,
      packageId,
      targetPartPath,
    );
    return [{ uri: targetUri, range: ZERO_RANGE }];
  };
}
