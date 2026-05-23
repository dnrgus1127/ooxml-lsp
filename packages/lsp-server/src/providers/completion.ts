import type {
  CompletionItem,
  CompletionParams,
} from "vscode-languageserver/node.js";
import { CompletionItemKind } from "vscode-languageserver/node.js";
import type { OoxmlWorkspace } from "../workspace.js";
import { getKindForVirtualUri, parsePackageIdAndPath } from "../dispatcher.js";

// ─── Static namespace completion lists ────────────────────────────────────────

const XLSX_NAMESPACES: CompletionItem[] = [
  {
    label: 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    kind: CompletionItemKind.Value,
    detail: "OOXML relationships namespace",
  },
  {
    label: 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"',
    kind: CompletionItemKind.Value,
    detail: "spreadsheetml main namespace",
  },
  {
    label: "workbook",
    kind: CompletionItemKind.Keyword,
    detail: "xlsx root element",
  },
  {
    label: "worksheet",
    kind: CompletionItemKind.Keyword,
    detail: "xlsx worksheet element",
  },
  {
    label: "sharedStrings",
    kind: CompletionItemKind.Keyword,
    detail: "xlsx sharedStrings element",
  },
  {
    label: "styleSheet",
    kind: CompletionItemKind.Keyword,
    detail: "xlsx styles element",
  },
];

const DOCX_NAMESPACES: CompletionItem[] = [
  {
    label: 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
    kind: CompletionItemKind.Value,
    detail: "WordprocessingML namespace",
  },
  {
    label: 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    kind: CompletionItemKind.Value,
    detail: "OOXML relationships namespace",
  },
  {
    label: "w:document",
    kind: CompletionItemKind.Keyword,
    detail: "docx document root",
  },
  {
    label: "w:body",
    kind: CompletionItemKind.Keyword,
    detail: "docx document body",
  },
  {
    label: "w:p",
    kind: CompletionItemKind.Keyword,
    detail: "docx paragraph",
  },
  {
    label: "w:r",
    kind: CompletionItemKind.Keyword,
    detail: "docx run",
  },
];

const PPTX_NAMESPACES: CompletionItem[] = [
  {
    label: 'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"',
    kind: CompletionItemKind.Value,
    detail: "PresentationML namespace",
  },
  {
    label: 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"',
    kind: CompletionItemKind.Value,
    detail: "DrawingML namespace",
  },
  {
    label: 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    kind: CompletionItemKind.Value,
    detail: "OOXML relationships namespace",
  },
  {
    label: "p:presentation",
    kind: CompletionItemKind.Keyword,
    detail: "pptx presentation root",
  },
  {
    label: "p:sld",
    kind: CompletionItemKind.Keyword,
    detail: "pptx slide",
  },
];

// ─── createCompletionProvider ─────────────────────────────────────────────────

export type CompletionHandler = (
  params: CompletionParams,
) => Promise<CompletionItem[] | null>;

/**
 * Factory for the LSP `textDocument/completion` handler.
 *
 * Returns a static list of namespace declarations and common element names
 * appropriate for the OOXML kind of the open document. Additionally, if the
 * workspace has loaded a package, it appends dynamic identifiers (style IDs,
 * defined names) from the analysis graph.
 */
export function createCompletionProvider(
  workspace: OoxmlWorkspace,
): CompletionHandler {
  return async function onCompletion(
    params: CompletionParams,
  ): Promise<CompletionItem[] | null> {
    const kind = getKindForVirtualUri(params.textDocument.uri);
    if (kind === undefined) return null;

    const { packageId } = parsePackageIdAndPath(params.textDocument.uri);
    const entry = workspace.getEntry(packageId);

    // Start with static namespace items
    const items: CompletionItem[] =
      kind === "xlsx"
        ? [...XLSX_NAMESPACES]
        : kind === "docx"
          ? [...DOCX_NAMESPACES]
          : [...PPTX_NAMESPACES];

    // Augment with dynamic identifiers from the analysis graph
    if (entry !== undefined) {
      const analysis = entry.analysis;

      if (analysis.kind === "xlsx") {
        const graph = analysis.graph;
        // Add defined names as completion items
        for (const dn of graph.definedNames) {
          items.push({
            label: dn.name,
            kind: CompletionItemKind.Variable,
            detail: `Defined name: ${dn.refersTo}`,
          });
        }
      } else if (analysis.kind === "docx") {
        const graph = analysis.graph;
        // Add style IDs from the document
        for (const [id, style] of graph.styleIndex.byId) {
          items.push({
            label: id,
            kind: CompletionItemKind.Class,
            detail: `Style: ${style.name ?? id} (${style.type})`,
          });
        }
      } else if (analysis.kind === "pptx") {
        const graph = analysis.graph;
        // Add theme color keys from any theme
        for (const [, theme] of graph.themes) {
          for (const key of theme.clrScheme.keys()) {
            items.push({
              label: key,
              kind: CompletionItemKind.Color,
              detail: `Theme color: ${key}`,
            });
          }
          break; // only use first theme
        }
      }
    }

    return items;
  };
}
