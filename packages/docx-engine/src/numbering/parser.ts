import {
  parseXml,
  walkElements,
  DiagnosticSeverity,
  DIAG_CODES,
} from "@ooxml-tools/ooxml-core";
import type { Diagnostic, XmlElement } from "@ooxml-tools/ooxml-core";
import type { AbstractNum, AbstractNumLevel, LevelOverride, NumInstance } from "../types.js";

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_PART_PATH = "word/numbering.xml";

// ─── Result type ─────────────────────────────────────────────────────────────

export interface ParseNumberingResult {
  abstractNums: AbstractNum[];
  numInstances: NumInstance[];
  diagnostics: Diagnostic[];
}

// ─── parseNumbering ───────────────────────────────────────────────────────────

/**
 * Parses a `word/numbering.xml` XML string and extracts all abstract numbering
 * definitions and concrete numbering instances.
 *
 * @param xml      Raw XML text of `word/numbering.xml`.
 * @param partPath OPC part path, defaults to `"word/numbering.xml"`.
 */
export function parseNumbering(
  xml: string,
  partPath = DEFAULT_PART_PATH,
): ParseNumberingResult {
  const diagnostics: Diagnostic[] = [];
  const abstractNums: AbstractNum[] = [];
  const numInstances: NumInstance[] = [];

  const { ast, parseErrors } = parseXml(xml);

  if (parseErrors.length > 0) {
    diagnostics.push({
      severity: DiagnosticSeverity.error,
      code: DIAG_CODES.MALFORMED_XML,
      message: `numbering.xml parse error: ${parseErrors[0]?.message ?? "unknown error"}`,
      source: "docx-engine",
      partPath,
    });
    return { abstractNums, numInstances, diagnostics };
  }

  walkElements(ast, (el) => {
    const name = el.name;

    // ── abstractNum ───────────────────────────────────────────────────────────
    // <w:abstractNum w:abstractNumId="0">
    if (name === "abstractNum") {
      const idStr = getAttr(el, "w:abstractNumId");
      if (idStr === undefined) return;

      const abstractNumId = parseInt(idStr, 10);
      const levels: AbstractNumLevel[] = [];

      for (const child of el.subElements) {
        if (child.name === "lvl") {
          const level = parseLvl(child);
          if (level !== undefined) levels.push(level);
        }
      }

      abstractNums.push({ abstractNumId, levels });
      return "skip";
    }

    // ── num instance ──────────────────────────────────────────────────────────
    // <w:num w:numId="1">
    if (name === "num") {
      const idStr = getAttr(el, "w:numId");
      if (idStr === undefined) return;

      const numId = parseInt(idStr, 10);
      let abstractNumId: number | undefined;
      const levelOverrides: LevelOverride[] = [];

      for (const child of el.subElements) {
        if (child.name === "abstractNumId") {
          const val = getAttr(child, "w:val");
          if (val !== undefined) abstractNumId = parseInt(val, 10);
        } else if (child.name === "lvlOverride") {
          const override = parseLvlOverride(child);
          if (override !== undefined) levelOverrides.push(override);
        }
      }

      if (abstractNumId !== undefined) {
        numInstances.push({ numId, abstractNumId, levelOverrides });
      }
      return "skip";
    }
  });

  return { abstractNums, numInstances, diagnostics };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseLvl(el: XmlElement): AbstractNumLevel | undefined {
  const ilvlStr = getAttr(el, "w:ilvl");
  if (ilvlStr === undefined) return undefined;

  const ilvl = parseInt(ilvlStr, 10);
  let numFmt = "decimal";
  let lvlText = "";
  let start = 1;

  for (const child of el.subElements) {
    switch (child.name) {
      case "numFmt": {
        const val = getAttr(child, "w:val");
        if (val !== undefined) numFmt = val;
        break;
      }
      case "lvlText": {
        const val = getAttr(child, "w:val");
        if (val !== undefined) lvlText = val;
        break;
      }
      case "start": {
        const val = getAttr(child, "w:val");
        if (val !== undefined) start = parseInt(val, 10);
        break;
      }
    }
  }

  return { ilvl, numFmt, lvlText, start };
}

function parseLvlOverride(el: XmlElement): LevelOverride | undefined {
  const ilvlStr = getAttr(el, "w:ilvl");
  if (ilvlStr === undefined) return undefined;

  const ilvl = parseInt(ilvlStr, 10);
  let startOverride: number | undefined;

  for (const child of el.subElements) {
    if (child.name === "startOverride") {
      const val = getAttr(child, "w:val");
      if (val !== undefined) startOverride = parseInt(val, 10);
    }
  }

  const override: LevelOverride = { ilvl };
  if (startOverride !== undefined) override.startOverride = startOverride;
  return override;
}

function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
