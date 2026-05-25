import { EventEmitter } from "node:events";

const SLOW_THRESHOLD_MS = 800;
const RING_SIZE = 50;

export interface MetricsSnapshot {
  count: number;
  avgMs: number;
  p99Ms: number;
}

export class RequestMetrics extends EventEmitter {
  private readonly ring: number[] = [];
  private pos = 0;
  private count = 0;

  record(durationMs: number): void {
    if (this.ring.length < RING_SIZE) {
      this.ring.push(durationMs);
    } else {
      this.ring[this.pos] = durationMs;
    }
    this.pos = (this.pos + 1) % RING_SIZE;
    this.count++;

    if (durationMs >= SLOW_THRESHOLD_MS) {
      process.stderr.write(`[ms-validator] slow request: ${durationMs}ms\n`);
      this.emit("slow", durationMs);
    }
  }

  getMetrics(): MetricsSnapshot {
    if (this.ring.length === 0) return { count: 0, avgMs: 0, p99Ms: 0 };
    const sorted = [...this.ring].sort((a, b) => a - b);
    const avg = sorted.reduce((s, v) => s + v, 0) / sorted.length;
    const p99Idx = Math.max(0, Math.ceil(sorted.length * 0.99) - 1);
    return {
      count: this.count,
      avgMs: Math.round(avg),
      p99Ms: sorted[p99Idx] ?? 0,
    };
  }
}
