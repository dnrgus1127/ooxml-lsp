import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { DocumentGraph } from "../types.js";
import {
  brokenStyleRefs,
  brokenCommentRefs,
  brokenFootnoteRefs,
  brokenEndnoteRefs,
} from "./rules.js";

// ─── runDocxDiagnostics ───────────────────────────────────────────────────────

/**
 * Runs all docx semantic diagnostic rules against a fully-assembled
 * {@link DocumentGraph} and returns the combined list of {@link Diagnostic}s.
 *
 * Rules executed:
 *  1. `brokenStyleRefs`   – style usages without a matching definition
 *  2. `brokenCommentRefs` – comment references without a matching comment
 *  3. `brokenFootnoteRefs`– footnote references without a matching footnote
 *  4. `brokenEndnoteRefs` – endnote references without a matching endnote
 */
export function runDocxDiagnostics(graph: DocumentGraph): Diagnostic[] {
  const diags: Diagnostic[] = [];

  diags.push(
    ...brokenStyleRefs(graph.document.styleUsages, graph.styleIndex),
  );
  diags.push(
    ...brokenCommentRefs(graph.document.commentRefs, graph.commentIndex),
  );
  diags.push(
    ...brokenFootnoteRefs(graph.document.footnoteRefs, graph.footnoteIndex),
  );
  diags.push(
    ...brokenEndnoteRefs(graph.document.endnoteRefs, graph.endnoteIndex),
  );

  return diags;
}
