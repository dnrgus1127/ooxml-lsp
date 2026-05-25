import { describe, it, expect, vi } from "vitest";
import { LruCache, makeCacheKey, hashPackage } from "../src/cache.js";
import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";

function makePackage(parts: Record<string, Uint8Array> = {}): OoxmlPackage {
  const map = new Map<string, import("@ooxml-tools/ooxml-core").OoxmlPart>();
  for (const [p, data] of Object.entries(parts)) {
    map.set(p, { path: p, data });
  }
  return {
    kind: "docx",
    parts: map,
    contentTypes: { defaults: {}, overrides: {} },
    relationships: {} as OoxmlPackage["relationships"],
  };
}

describe("LruCache", () => {
  it("returns undefined on miss", () => {
    const c = new LruCache(4);
    expect(c.get("x")).toBeUndefined();
  });

  it("returns cached value on hit", () => {
    const c = new LruCache(4);
    c.set("k", []);
    expect(c.get("k")).toEqual([]);
  });

  it("evicts oldest entry when over capacity", () => {
    const c = new LruCache(2);
    c.set("a", []);
    c.set("b", []);
    c.set("c", []);
    expect(c.get("a")).toBeUndefined();
    expect(c.get("b")).toBeDefined();
    expect(c.get("c")).toBeDefined();
  });

  it("hitting a key bumps it to most-recent", () => {
    const c = new LruCache(2);
    c.set("a", []);
    c.set("b", []);
    c.get("a"); // access a → b is now oldest
    c.set("c", []); // b should be evicted
    expect(c.get("a")).toBeDefined();
    expect(c.get("b")).toBeUndefined();
    expect(c.get("c")).toBeDefined();
  });

  it("no-ops when capacity is 0", () => {
    const c = new LruCache(0);
    c.set("k", []);
    expect(c.get("k")).toBeUndefined();
    expect(c.size).toBe(0);
  });
});

describe("hashPackage", () => {
  it("same content → same hash", () => {
    const a = makePackage({ "word/document.xml": new Uint8Array([1, 2, 3]) });
    const b = makePackage({ "word/document.xml": new Uint8Array([1, 2, 3]) });
    expect(hashPackage(a)).toBe(hashPackage(b));
  });

  it("different content → different hash", () => {
    const a = makePackage({ "word/document.xml": new Uint8Array([1, 2, 3]) });
    const b = makePackage({ "word/document.xml": new Uint8Array([1, 2, 4]) });
    expect(hashPackage(a)).not.toBe(hashPackage(b));
  });

  it("part order does not affect hash", () => {
    const a = makePackage({
      "b.xml": new Uint8Array([2]),
      "a.xml": new Uint8Array([1]),
    });
    const b = makePackage({
      "a.xml": new Uint8Array([1]),
      "b.xml": new Uint8Array([2]),
    });
    expect(hashPackage(a)).toBe(hashPackage(b));
  });
});

describe("makeCacheKey", () => {
  it("includes version in key", () => {
    const pkg = makePackage({ "word/document.xml": new Uint8Array([1]) });
    const k1 = makeCacheKey(pkg, "Microsoft365");
    const k2 = makeCacheKey(pkg, "Office2007");
    expect(k1).not.toBe(k2);
  });
});

// Integration: sidecar called only once for N identical calls
describe("MsValidator LRU cache integration", () => {
  it("calls sidecar only once for N identical validatePackage calls", async () => {
    const { MsValidatorProcess } = await import("../src/spawn.js");
    const { MsValidator } = await import("../src/index.js");
    const { RequestMetrics } = await import("../src/metrics.js");

    let callCount = 0;
    let lineHandler: ((l: string) => void) | undefined;

    const transport = {
      write(line: string) {
        const req = JSON.parse(line) as { id: string };
        callCount++;
        // Respond immediately.
        lineHandler?.(JSON.stringify({ id: req.id, ok: true, diagnostics: [] }));
      },
      onLine(h: (l: string) => void) { lineHandler = h; },
      onExit(_h: (code: number | null) => void) {},
      kill() {},
    };

    const proc = new MsValidatorProcess(() => transport);
    const metrics = new RequestMetrics();
    const validator = new MsValidator(proc, "Microsoft365", 5000, 32, metrics);

    const pkg = makePackage({ "word/document.xml": new Uint8Array([10, 20]) });

    for (let i = 0; i < 5; i++) {
      await validator.validatePackage(pkg);
    }

    expect(callCount).toBe(1);
  });
});
