import type { TextEdit } from "vscode-languageserver/node.js";
import type { TextDocument } from "vscode-languageserver-textdocument";
import type { DocumentFormattingParams } from "vscode-languageserver/node.js";

/**
 * Formats an XML document into pretty-printed form.
 *
 * Algorithm: tokenize on tag boundaries, track nesting depth, emit each
 * token on its own indented line. Self-closing tags, processing
 * instructions (`<?…?>`), comments (`<!--…-->`) and DOCTYPE-style markers
 * (`<!…>`) do not change depth. Mixed-content text is emitted inline.
 */
export function formatXml(input: string, indentUnit: string): string {
  // Split on any tag, keeping the tag tokens in the result array.
  const tokens = input.split(/(<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]+>)/g);

  let depth = 0;
  const lines: string[] = [];
  let pendingText = "";

  const flushText = (): void => {
    const trimmed = pendingText.trim();
    pendingText = "";
    if (trimmed.length === 0) return;
    // Attach inline text to the previous tag line when present.
    if (lines.length > 0) {
      lines[lines.length - 1] += trimmed;
    } else {
      lines.push(indentUnit.repeat(depth) + trimmed);
    }
  };

  for (const token of tokens) {
    if (token === "") continue;

    if (!token.startsWith("<")) {
      pendingText += token;
      continue;
    }

    const isClosing = token.startsWith("</");
    const isSelfClosing = token.endsWith("/>");
    const isMeta =
      token.startsWith("<?") ||
      token.startsWith("<!--") ||
      token.startsWith("<![CDATA[") ||
      token.startsWith("<!");

    flushText();

    if (isClosing) {
      depth = Math.max(0, depth - 1);
      lines.push(indentUnit.repeat(depth) + token);
    } else if (isSelfClosing || isMeta) {
      lines.push(indentUnit.repeat(depth) + token);
    } else {
      lines.push(indentUnit.repeat(depth) + token);
      depth++;
    }
  }

  flushText();

  return lines.join("\n") + "\n";
}

/**
 * LSP `textDocument/formatting` handler factory.
 */
export function createFormattingProvider(documents: {
  get(uri: string): TextDocument | undefined;
}) {
  return (params: DocumentFormattingParams): TextEdit[] | null => {
    const doc = documents.get(params.textDocument.uri);
    if (doc === undefined) return null;

    const indentChar = params.options.insertSpaces ? " " : "\t";
    const indentUnit = params.options.insertSpaces
      ? indentChar.repeat(Math.max(1, params.options.tabSize))
      : "\t";

    const original = doc.getText();
    const formatted = formatXml(original, indentUnit);
    if (formatted === original) return null;

    return [
      {
        range: {
          start: { line: 0, character: 0 },
          end: doc.positionAt(original.length),
        },
        newText: formatted,
      },
    ];
  };
}
