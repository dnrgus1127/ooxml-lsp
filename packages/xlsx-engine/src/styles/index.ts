import { parseXml, walkElements } from "@ooxml-tools/ooxml-core";
import type { XmlElement } from "@ooxml-tools/ooxml-core";
import type { StyleIndex } from "../types.js";

// ─── parseStyles ──────────────────────────────────────────────────────────────

/**
 * Parses a `styles.xml` string into a {@link StyleIndex}.
 *
 * - `<numFmts>` → `numFmts` record mapping numFmtId → format code.
 * - `<cellXfs>` → `xfs` array of `{ numFmtId, fontId }` per cell XF.
 */
export function parseStyles(xml: string): StyleIndex {
  const numFmts: Record<number, string> = {};
  const xfs: Array<{ numFmtId: number; fontId: number }> = [];

  const { ast, parseErrors } = parseXml(xml);
  if (parseErrors.length > 0) return { numFmts, xfs };

  walkElements(ast, (el) => {
    const name = el.name;
    if (name === null) return;

    if (name === "numFmts") {
      for (const child of el.subElements) {
        if (child.name !== "numFmt") continue;
        const idRaw = getAttr(child, "numFmtId");
        const code = getAttr(child, "formatCode");
        if (idRaw !== undefined && code !== undefined) {
          numFmts[parseInt(idRaw, 10)] = code;
        }
      }
      return "skip";
    }

    if (name === "cellXfs") {
      for (const child of el.subElements) {
        if (child.name !== "xf") continue;
        const numFmtIdRaw = getAttr(child, "numFmtId");
        const fontIdRaw = getAttr(child, "fontId");
        xfs.push({
          numFmtId: numFmtIdRaw !== undefined ? parseInt(numFmtIdRaw, 10) : 0,
          fontId: fontIdRaw !== undefined ? parseInt(fontIdRaw, 10) : 0,
        });
      }
      return "skip";
    }
  });

  return { numFmts, xfs };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
