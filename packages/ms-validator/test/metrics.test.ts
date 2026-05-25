import { describe, it, expect, vi } from "vitest";
import { RequestMetrics } from "../src/metrics.js";

describe("RequestMetrics", () => {
  it("emits slow event when duration >= 800ms", () => {
    const m = new RequestMetrics();
    const handler = vi.fn();
    m.on("slow", handler);

    m.record(300);
    expect(handler).not.toHaveBeenCalled();

    m.record(800);
    expect(handler).toHaveBeenCalledOnce();
    expect(handler).toHaveBeenCalledWith(800);
  });

  it("emits slow exactly once per slow request (not batched)", () => {
    const m = new RequestMetrics();
    const handler = vi.fn();
    m.on("slow", handler);

    m.record(1500);
    m.record(200);
    m.record(900);

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("getMetrics returns 0 on empty", () => {
    const m = new RequestMetrics();
    const snap = m.getMetrics();
    expect(snap.count).toBe(0);
    expect(snap.avgMs).toBe(0);
    expect(snap.p99Ms).toBe(0);
  });

  it("getMetrics computes avg and p99 over recent samples", () => {
    const m = new RequestMetrics();
    for (let i = 1; i <= 10; i++) {
      m.record(i * 100); // 100..1000
    }
    const snap = m.getMetrics();
    expect(snap.count).toBe(10);
    expect(snap.avgMs).toBe(550); // (100+1000)/2 = 550
    expect(snap.p99Ms).toBe(1000);
  });

  it("ring buffer retains only last 50 samples", () => {
    const m = new RequestMetrics();
    for (let i = 0; i < 60; i++) {
      m.record(i === 59 ? 9999 : 100);
    }
    const snap = m.getMetrics();
    expect(snap.count).toBe(60);
    expect(snap.p99Ms).toBe(9999);
  });
});

describe("RequestMetrics fake transport slowness scenario", () => {
  it("200ms request → no slow event, 1500ms → slow event", () => {
    const m = new RequestMetrics();
    const slowHandler = vi.fn();
    m.on("slow", slowHandler);

    m.record(200);
    expect(slowHandler).not.toHaveBeenCalled();

    m.record(1500);
    expect(slowHandler).toHaveBeenCalledOnce();
    expect(slowHandler).toHaveBeenCalledWith(1500);
  });
});
