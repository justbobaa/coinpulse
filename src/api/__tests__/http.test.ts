import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearCooldown, secondsLeft } from "../cooldown";
import { ApiError } from "../errors";
import { getJson } from "../http";

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });

describe("getJson", () => {
  beforeEach(() => clearCooldown());
  afterEach(() => vi.restoreAllMocks());

  it("returns parsed JSON on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ ok: 1 })));
    await expect(getJson("/x")).resolves.toEqual({ ok: 1 });
  });

  it("retries 5xx with backoff and then succeeds", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(json({ ok: 2 }));
    vi.stubGlobal("fetch", f);
    await expect(getJson("/x", { baseDelayMs: 1 })).resolves.toEqual({ ok: 2 });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("retries network failures, then gives up with a network error", async () => {
    const f = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", f);
    await expect(getJson("/x", { retries: 2, baseDelayMs: 1 })).rejects.toMatchObject({ kind: "network" });
    expect(f).toHaveBeenCalledTimes(3);
  });

  it("does not retry 4xx", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    vi.stubGlobal("fetch", f);
    await expect(getJson("/x", { baseDelayMs: 1 })).rejects.toMatchObject({ kind: "client", status: 404 });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("on 429 reads Retry-After, starts a cooldown and does not retry", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 429, headers: { "retry-after": "42" } }));
    vi.stubGlobal("fetch", f);
    await expect(getJson("/x", { baseDelayMs: 1 })).rejects.toMatchObject({ kind: "rate-limit", retryAfter: 42 });
    expect(f).toHaveBeenCalledTimes(1);
    expect(secondsLeft()).toBeGreaterThan(40);
  });

  it("refuses to call the network while a cooldown is active", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 429 }));
    vi.stubGlobal("fetch", f);
    await expect(getJson("/x")).rejects.toBeInstanceOf(ApiError);
    await expect(getJson("/x")).rejects.toMatchObject({ kind: "rate-limit" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("surfaces an aborted request as kind 'aborted'", async () => {
    const ctrl = new AbortController();
    vi.stubGlobal(
      "fetch",
      vi.fn((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal?.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))))),
    );
    const p = getJson("/x", { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ kind: "aborted" });
  });
});
