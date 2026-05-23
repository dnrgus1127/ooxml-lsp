import type { XmlElement } from "@ooxml-tools/ooxml-core";

/**
 * Decodes a UTF-8 `Uint8Array` to a string in chunks to avoid call-stack
 * overflow on large parts.
 */
export function decodeBytes(bytes: Uint8Array): string {
  const CHUNK = 8192;
  let out = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    out += String.fromCharCode(
      ...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)),
    );
  }
  return out;
}

/**
 * Recursively collects all `<w:t>` text content within an XML element subtree.
 * Concatenates the text of all `textContents` from any element whose local name
 * is `"t"` (i.e. `<w:t>`).
 */
export function collectText(el: XmlElement): string {
  const parts: string[] = [];

  if (el.name === "t") {
    for (const tc of el.textContents) {
      if (typeof tc.text === "string") parts.push(tc.text);
    }
  }

  for (const child of el.subElements) {
    const childText = collectText(child);
    if (childText.length > 0) parts.push(childText);
  }

  return parts.join("");
}

/**
 * Returns the value of an attribute by name, or `undefined` if absent or null.
 */
export function getAttr(el: XmlElement, name: string): string | undefined {
  const attr = el.attributes.find((a) => a.key === name);
  if (attr === undefined) return undefined;
  const val = attr.value;
  return val === null ? undefined : val;
}
