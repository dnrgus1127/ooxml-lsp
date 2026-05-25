import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";
import type { Diagnostic } from "@ooxml-tools/ooxml-core";
import type { FileFormatVersion } from "./protocol.js";

// djb2 hash over a Uint8Array — fast, good distribution for cache keys.
function djb2(data: Uint8Array): number {
  let h = 5381;
  for (let i = 0; i < data.length; i++) {
    h = (((h << 5) + h) + (data[i] ?? 0)) >>> 0;
  }
  return h;
}

// Stable hash of an OoxmlPackage: sorted part paths + their contents.
export function hashPackage(pkg: OoxmlPackage): string {
  const sortedPaths = [...pkg.parts.keys()].sort();
  let combined = 5381;
  for (const p of sortedPaths) {
    // Hash the path string itself.
    for (let i = 0; i < p.length; i++) {
      combined = (((combined << 5) + combined) + p.charCodeAt(i)) >>> 0;
    }
    const part = pkg.parts.get(p);
    if (part !== undefined) {
      combined = (((combined << 5) + combined) + djb2(part.data)) >>> 0;
    }
  }
  return combined.toString(16);
}

export function makeCacheKey(pkg: OoxmlPackage, version: FileFormatVersion): string {
  return `${hashPackage(pkg)}:${version}`;
}

// Minimal LRU cache: Map preserves insertion order; on hit we delete+reinsert to move to end.
export class LruCache {
  private readonly map = new Map<string, Diagnostic[]>();

  constructor(private readonly capacity: number) {}

  get(key: string): Diagnostic[] | undefined {
    const val = this.map.get(key);
    if (val === undefined) return undefined;
    // Move to end (most-recently-used).
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: string, value: Diagnostic[]): void {
    if (this.capacity <= 0) return;
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    // Evict least-recently-used entry when over capacity.
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
  }

  get size(): number { return this.map.size; }

  clear(): void { this.map.clear(); }
}
