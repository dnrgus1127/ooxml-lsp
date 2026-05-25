import { EventEmitter } from "node:events";
import type { ChildProcess } from "node:child_process";
import type { MsResponse } from "./protocol.js";

// Transport abstraction for testability — production uses real child_process.
export interface MsValidatorTransport {
  write(line: string): void;
  onLine(handler: (line: string) => void): void;
  onExit(handler: (code: number | null) => void): void;
  kill(): void;
}

export interface SpawnFn {
  (): MsValidatorTransport;
}

interface PendingRequest {
  resolve: (res: MsResponse) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const RETRY_WINDOW_MS = 60_000;
const MAX_RETRIES = 3;
const DEFAULT_TIMEOUT_MS = 5_000;

// Wraps a real ChildProcess into a MsValidatorTransport.
export function childProcessTransport(proc: ChildProcess): MsValidatorTransport {
  let lineHandler: ((line: string) => void) | undefined;
  let buf = "";

  proc.stdout?.on("data", (chunk: Buffer | string) => {
    buf += typeof chunk === "string" ? chunk : chunk.toString("utf8");
    let nl: number;
    while ((nl = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line.length > 0) lineHandler?.(line);
    }
  });

  return {
    write(line) {
      proc.stdin?.write(line + "\n");
    },
    onLine(handler) {
      lineHandler = handler;
    },
    onExit(handler) {
      proc.on("exit", (code) => handler(code));
    },
    kill() {
      proc.kill();
    },
  };
}

export class MsValidatorProcess extends EventEmitter {
  private transport: MsValidatorTransport | null = null;
  private pending = new Map<string, PendingRequest>();
  private nextId = 0;
  private crashTimes: number[] = [];
  private disabled = false;

  constructor(private readonly spawnFn: SpawnFn) {
    super();
  }

  private start(): void {
    if (this.disabled) return;
    const transport = this.spawnFn();
    this.transport = transport;

    transport.onLine((line) => {
      let msg: MsResponse;
      try {
        msg = JSON.parse(line) as MsResponse;
      } catch {
        return;
      }
      const pending = this.pending.get(msg.id);
      if (pending === undefined) return;
      clearTimeout(pending.timer);
      this.pending.delete(msg.id);
      pending.resolve(msg);
    });

    transport.onExit((code) => {
      this.transport = null;
      // Reject all in-flight requests.
      for (const [id, req] of this.pending) {
        clearTimeout(req.timer);
        req.reject(new Error(`ms-validator exited with code ${String(code)}`));
        this.pending.delete(id);
      }
      if (this.disabled) return;
      this.handleCrash();
    });
  }

  private handleCrash(): void {
    const now = Date.now();
    // Evict crash records outside the window.
    this.crashTimes = this.crashTimes.filter((t) => now - t < RETRY_WINDOW_MS);
    this.crashTimes.push(now);

    if (this.crashTimes.length > MAX_RETRIES) {
      this.disabled = true;
      this.emit("unavailable");
      return;
    }

    this.start();
  }

  // Sends a NDJSON request and returns a promise for the response.
  request<TRes extends MsResponse>(
    method: string,
    params: Record<string, unknown>,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  ): Promise<TRes> {
    if (this.disabled) {
      return Promise.reject(new Error("ms-validator is permanently disabled"));
    }

    if (this.transport === null) {
      this.start();
    }

    const id = `req-${String(this.nextId++)}`;
    return new Promise<TRes>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`ms-validator request ${id} timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      this.pending.set(id, {
        resolve: resolve as (res: MsResponse) => void,
        reject,
        timer,
      });

      this.transport?.write(JSON.stringify({ id, method, params }));
    });
  }

  dispose(): void {
    this.disabled = true;
    for (const [id, req] of this.pending) {
      clearTimeout(req.timer);
      req.reject(new Error("MsValidatorProcess disposed"));
      this.pending.delete(id);
    }
    this.transport?.kill();
    this.transport = null;
  }
}
