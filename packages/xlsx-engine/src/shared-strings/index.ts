import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { SharedStringIndex } from "../types.js";

// ─── parseSharedStrings ───────────────────────────────────────────────────────

/**
 * Parses a `sharedStrings.xml` string and returns a flat array of string values.
 *
 * - Simple `<si><t>…</t></si>` entries are read directly.
 * - Rich-text `<si><r><t>…</t></r>…</si>` runs are concatenated in order.
 */
export function parseSharedStrings(xml: string): SharedStringIndex {
  const items: string[] = [];

  const { ast, parseErrors } = parseXml(xml);
  if (parseErrors.length > 0) return { items };

  walkElements(ast, (el) => {
    if (el.name !== "si") return;

    let text = "";

    // Check for simple <t> child (no rich-text runs)
    const simpleT = el.subElements.find((c) => c.name === "t");
    if (simpleT !== undefined) {
      text = simpleT.textContents.map((t) => t.text ?? "").join("");
    } else {
      // Rich-text: concatenate <r><t>…</t></r> runs
      for (const run of el.subElements) {
        if (run.name !== "r") continue;
        const runT = run.subElements.find((c) => c.name === "t");
        if (runT !== undefined) {
          text += runT.textContents.map((t) => t.text ?? "").join("");
        }
      }
    }

    items.push(text);
    return "skip";
  });

  return { items };
}
