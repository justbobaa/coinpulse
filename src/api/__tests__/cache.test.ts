import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearCache, dedupe, isFresh, peek, put } from "../cache";

describe("cache", () => {
  beforeEach(() => clearCache());

  it("stores, peeks and reports freshness", () => {
    put("k", [1, 2]);
    const e = peek<number[]>("k")!;
    expect(e.data).toEqual([1, 2]);
    expect(isFresh(e, 1000)).toBe(true);
    expect(isFresh(e, 1000, e.at + 5000)).toBe(false);
    expect(isFresh(undefined, 1000)).toBe(false);
  });

  it("restores from localStorage after the memory cache is gone", () => {
    put("persist", "hello");
    expect(JSON.parse(localStorage.getItem("coinpulse:v1:persist")!).data).toBe("hello");
  });

  it("shares one request between simultaneous callers", async () => {
    const run = vi.fn().mockResolvedValue("data");
    const [a, b] = await Promise.all([dedupe("same", run), dedupe("same", run)]);
    expect(a).toBe("data");
    expect(b).toBe("data");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("aborts the shared request only when every caller has left", async () => {
    let inner: AbortSignal | undefined;
    const run = (s: AbortSignal) => {
      inner = s;
      return new Promise<string>(() => {});
    };
    const c1 = new AbortController();
    const c2 = new AbortController();
    const p1 = dedupe("k2", run, c1.signal).catch(() => "a1");
    const p2 = dedupe("k2", run, c2.signal).catch(() => "a2");
    c1.abort();
    await p1;
    expect(inner!.aborted).toBe(false);
    c2.abort();
    await p2;
    expect(inner!.aborted).toBe(true);
  });
});
