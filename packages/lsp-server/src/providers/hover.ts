import type { HoverParams, Hover, MarkupContent } from "vscode-languageserver/node.js";
import { MarkupKind } from "vscode-languageserver/node.js";
import type { OoxmlWorkspace } from "../workspace.js";
import { getKindForVirtualUri, parsePackageIdAndPath } from "../dispatcher.js";
import {
  hoverSharedString,
  hoverXlsxStyle,
  definitionOfXlsxRelId,
} from "@ooxml-tools/sdk";

// ─── Token extraction ─────────────────────────────────────────────────────────

/**
 * Returns `true` for characters that form part of a word token.
 * Includes alphanumerics, underscore, dot and hyphen to handle
 * identifiers like `rId1`, `Normal`, `accent1`, `0`.
 */
function isWordChar(ch: string): boolean {
  return /[\w.-]/.test(ch);
}

/**
 * Extracts the word token at the given (line, character) position by expanding
 * left and right from that position until a non-word character is found.
 */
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

// ─── createHoverProvider ─────────────────────────────────────────────────────

export type HoverHandler = (params: HoverParams) => Promise<Hover | null>;

/**
 * Factory for the LSP `textDocument/hover` handler.
 *
 * Token detection heuristics (kind=xlsx):
 * - Pure integer → try shared-string index, then style index
 * - `rId\d+` pattern → relationship target path
 *
 * Returns `null` when no meaningful hover info can be produced.
 */
export function createHoverProvider(workspace: OoxmlWorkspace): HoverHandler {
  return async function onHover(params: HoverParams): Promise<Hover | null> {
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

    let markdown: string | undefined;
    const analysis = entry.analysis;

    if (analysis.kind === "xlsx") {
      const graph = analysis.graph;

      if (/^\d+$/.test(token)) {
        const idx = parseInt(token, 10);
        const str = hoverSharedString(graph, idx);
        if (str !== undefined) {
          markdown = `**Shared String #${idx}**: ${str}`;
        } else {
          const style = hoverXlsxStyle(graph, idx);
          if (style !== undefined) {
            markdown = `**Style #${idx}**${
              style.numFmt !== undefined ? `: numFmt=${style.numFmt}` : ""
            }`;
          }
        }
      } else if (/^rId\d+$/i.test(token)) {
        const relDef = definitionOfXlsxRelId(graph, partPath, token);
        if (relDef !== undefined) {
          markdown = `**Relationship \`${token}\`**: → \`${relDef.targetPart}\``;
        }
      }
    } else if (analysis.kind === "docx") {
      const graph = analysis.graph;
      // Treat alphanumeric token as a possible style ID
      if (/^[A-Za-z]/.test(token)) {
        const style = graph.styleIndex.byId.get(token);
        if (style !== undefined) {
          const chain = graph.styleIndex.resolveChain(token);
          const chainNames = chain.map((s) => s.name ?? s.styleId).join(" → ");
          markdown = `**Style \`${token}\`**: ${style.name ?? token}\n\nChain: ${chainNames}`;
        }
      }
    } else if (analysis.kind === "pptx") {
      const graph = analysis.graph;
      if (/^rId\d+$/i.test(token)) {
        const relDef = graph.relationships.resolve(partPath, token);
        if (relDef !== undefined) {
          markdown = `**Relationship \`${token}\`**: → \`${relDef.resolvedTarget}\``;
        }
      } else if (/^[A-Za-z]/.test(token)) {
        markdown = `**Token**: \`${token}\``;
      }
    }

    if (markdown === undefined) return null;

    const contents: MarkupContent = {
      kind: MarkupKind.Markdown,
      value: markdown,
    };
    return { contents };
  };
}
