import { describe, it, expect, vi } from "vitest";
import { MsValidatorProcess } from "../src/spawn.js";
import type { MsValidatorTransport } from "../src/spawn.js";
import type { MsValidateResponse, MsErrorResponse } from "../src/protocol.js";

// Creates a controllable fake transport.
function makeTransport(): {
  transport: MsValidatorTransport;
  emit: (line: string) => void;
  triggerExit: (code: number | null) => void;
  killed: () => boolean;
} {
  let lineHandler: ((line: string) => void) | undefined;
  let exitHandler: ((code: number | null) => void) | undefined;
  let isKilled = false;
  const written: string[] = [];

  const transport: MsValidatorTransport = {
    write(line) {
      written.push(line);
    },
    onLine(handler) {
      lineHandler = handler;
    },
    onExit(handler) {
      exitHandler = handler;
    },
    kill() {
      isKilled = true;
    },
  };

  return {
    transport,
    emit(line) {
      lineHandler?.(line);
    },
    triggerExit(code) {
      exitHandler?.(code);
    },
    killed: () => isKilled,
  };
}

describe("MsValidatorProcess", () => {
  it("sends a request and resolves with response", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);

    const promise = proc.request<MsValidateResponse>("validate", { packageBytes: "abc", fileFormatVersion: "Microsoft365" });

    // Simulate the .NET sidecar echoing back a valid response.
    const req = JSON.parse(fake.transport ? "{}" : "{}");
    void req; // unused — we emit the response by reading written lines
    // The request was written; parse id from it.
    const written = (fake.transport as unknown as { write: (l: string) => void });
    void written;

    // Emit response matching the first pending request id (req-0).
    const res: MsValidateResponse = {
      id: "req-0",
      ok: true,
      diagnostics: [
        {
          severity: "error",
          code: "Sch_Test",
          message: "test error",
          partUri: "/word/document.xml",
        },
      ],
    };
    fake.emit(JSON.stringify(res));

    const result = await promise;
    expect(result.ok).toBe(true);
    expect(result.diagnostics).toHaveLength(1);
  });

  it("rejects on timeout", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);

    await expect(
      proc.request("validate", {}, 10),
    ).rejects.toThrow(/timed out/);
  });

  it("rejects all in-flight requests when process exits", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);

    const promise = proc.request("validate", {}, 10_000);

    fake.triggerExit(1);

    await expect(promise).rejects.toThrow(/exited/);
  });

  it("restarts on crash and emits unavailable after max retries", async () => {
    let spawnCount = 0;
    const fakes: ReturnType<typeof makeTransport>[] = [];

    const proc = new MsValidatorProcess(() => {
      const f = makeTransport();
      fakes.push(f);
      spawnCount++;
      return f.transport;
    });

    const unavailableFired = vi.fn();
    proc.on("unavailable", unavailableFired);

    // Trigger first request so process spawns.
    const p1 = proc.request("validate", {}, 10_000);
    // Crash it — triggers restart.
    fakes[0]?.triggerExit(1);
    await expect(p1).rejects.toThrow();

    // Crash restart 1.
    fakes[1]?.triggerExit(1);
    // Crash restart 2.
    fakes[2]?.triggerExit(1);
    // Crash restart 3 — exceeds MAX_RETRIES (3 crashes logged before restart 3 fires).
    fakes[3]?.triggerExit(1);

    // Allow microtasks to settle.
    await new Promise((r) => setTimeout(r, 0));

    expect(unavailableFired).toHaveBeenCalled();
    expect(spawnCount).toBeGreaterThanOrEqual(4);
  });

  it("dispose kills transport and rejects pending", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);

    const promise = proc.request("validate", {}, 10_000);
    proc.dispose();

    await expect(promise).rejects.toThrow(/disposed/);
    expect(fake.killed()).toBe(true);
  });

  it("rejects immediately when disabled", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);
    proc.dispose();

    await expect(proc.request("validate", {})).rejects.toThrow(/permanently disabled/);
  });

  it("ignores malformed JSON lines", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);

    const promise = proc.request<MsValidateResponse>("validate", {}, 10_000);

    // Emit garbage first, then valid response.
    fake.emit("not json {{{");
    const res: MsValidateResponse = { id: "req-0", ok: true, diagnostics: [] };
    fake.emit(JSON.stringify(res));

    const result = await promise;
    expect(result.ok).toBe(true);
  });

  it("handles error response", async () => {
    const fake = makeTransport();
    const proc = new MsValidatorProcess(() => fake.transport);

    const promise = proc.request<MsErrorResponse>("validate", {}, 10_000);

    const res: MsErrorResponse = { id: "req-0", ok: false, error: { code: "E_LOAD", message: "load failed" } };
    fake.emit(JSON.stringify(res));

    const result = await promise;
    expect(result.ok).toBe(false);
  });
});
