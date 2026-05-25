import { describe, it, expect, vi } from "vitest";
import { MsValidatorProcess } from "../src/spawn.js";
import { MsValidator } from "../src/index.js";
import { RequestMetrics } from "../src/metrics.js";
import type { OoxmlPackage } from "@ooxml-tools/ooxml-core";

function makePackage(): OoxmlPackage {
  return {
    kind: "docx",
    parts: new Map([
      ["word/document.xml", { path: "word/document.xml", data: new Uint8Array([1, 2, 3]) }],
    ]),
    contentTypes: { defaults: {}, overrides: {} },
    relationships: {} as OoxmlPackage["relationships"],
  };
}

describe("warmup serialization", () => {
  it("first validatePackage call waits for warmup to complete", async () => {
    const order: string[] = [];

    let lineHandler: ((l: string) => void) | undefined;
    let warmupResolve: (() => void) | undefined;

    // Warmup promise that we control manually.
    const warmupPromise = new Promise<void>((res) => {
      warmupResolve = res;
    }).then(() => { order.push("warmup-done"); });

    const transport = {
      write(line: string) {
        const req = JSON.parse(line) as { id: string };
        // Respond to validation requests immediately (not warmup).
        lineHandler?.(JSON.stringify({ id: req.id, ok: true, diagnostics: [] }));
      },
      onLine(h: (l: string) => void) { lineHandler = h; },
      onExit(_h: (code: number | null) => void) {},
      kill() {},
    };

    const proc = new MsValidatorProcess(() => transport);
    const metrics = new RequestMetrics();
    const validator = new MsValidator(proc, "Microsoft365", 5000, 32, metrics, warmupPromise);

    // Start validation — it should be blocked behind warmup.
    const validationDone = validator.validatePackage(makePackage()).then(() => {
      order.push("validation-done");
    });

    // Warmup hasn't resolved yet, give a tick.
    await Promise.resolve();
    expect(order).toEqual([]);

    // Resolve warmup.
    warmupResolve!();
    await warmupPromise;

    await validationDone;
    expect(order).toEqual(["warmup-done", "validation-done"]);
  });

  it("second validatePackage does not wait for already-settled warmup", async () => {
    let lineHandler: ((l: string) => void) | undefined;

    const transport = {
      write(line: string) {
        const req = JSON.parse(line) as { id: string };
        lineHandler?.(JSON.stringify({ id: req.id, ok: true, diagnostics: [] }));
      },
      onLine(h: (l: string) => void) { lineHandler = h; },
      onExit(_h: (code: number | null) => void) {},
      kill() {},
    };

    const proc = new MsValidatorProcess(() => transport);
    const metrics = new RequestMetrics();
    const alreadyResolved = Promise.resolve();
    const validator = new MsValidator(proc, "Microsoft365", 5000, 32, metrics, alreadyResolved);

    const pkg = makePackage();
    // First call — consumes warmupPromise.
    await validator.validatePackage(pkg);
    // Second call — warmupPromise is now undefined, should just run.
    const result = await validator.validatePackage(pkg);
    expect(result).toEqual([]);
  });
});
