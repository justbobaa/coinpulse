import { useCallback, useEffect, useRef, useState } from "react";
import { isFresh, peek } from "../api/cache";
import { ApiError, isAbort } from "../api/errors";
import { secondsLeft, subscribeCooldown } from "../api/cooldown";

interface Options {
  /** Cache key. null disables the resource. */
  key: string | null;
  fetcher: (signal: AbortSignal) => Promise<unknown>;
  ttlMs: number;
  /** Re-fetch on this interval while the tab is visible. */
  refreshMs?: number;
}

type Status = "idle" | "loading" | "refreshing" | "success" | "error";

/**
 * Stale-while-revalidate data hook.
 *  - shows cached data immediately (even if stale) and refreshes behind it
 *  - cancels the in-flight request when the key changes or the component unmounts
 *  - when we hit a rate limit it waits out the cooldown, then retries by itself
 */
export function useResource<T>({ key, fetcher, ttlMs, refreshMs }: Options) {
  const [data, setData] = useState<T | undefined>(() => (key ? peek<T>(key)?.data : undefined));
  const [updatedAt, setUpdatedAt] = useState<number | undefined>(() => (key ? peek<T>(key)?.at : undefined));
  const [error, setError] = useState<ApiError | null>(null);
  const [status, setStatus] = useState<Status>(() => (key ? (peek(key) ? "success" : "loading") : "idle"));

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const controllerRef = useRef<AbortController | null>(null);

  const run = useCallback(
    async (k: string, force: boolean) => {
      const cached = peek<T>(k);
      if (!force && isFresh(cached, ttlMs)) return;

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      setStatus(cached ? "refreshing" : "loading");
      try {
        const result = (await fetcherRef.current(controller.signal)) as T;
        if (controller.signal.aborted) return;
        setData(result);
        setUpdatedAt(Date.now());
        setError(null);
        setStatus("success");
      } catch (e) {
        if (isAbort(e) || controller.signal.aborted) return;
        setError(e instanceof ApiError ? e : new ApiError("network", "Something went wrong."));
        setStatus("error");
      }
    },
    [ttlMs],
  );

  // load on key change
  useEffect(() => {
    if (!key) {
      setData(undefined);
      setUpdatedAt(undefined);
      setStatus("idle");
      return;
    }
    const cached = peek<T>(key);
    setData(cached?.data);
    setUpdatedAt(cached?.at);
    setError(null);
    setStatus(cached ? "success" : "loading");
    void run(key, false);
    return () => controllerRef.current?.abort();
  }, [key, run]);

  // background refresh
  useEffect(() => {
    if (!key || !refreshMs) return;
    const id = setInterval(() => {
      if (!document.hidden) void run(key, true);
    }, refreshMs);
    const onVisible = () => {
      if (!document.hidden) void run(key, false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key, refreshMs, run]);

  // after a rate limit, retry automatically once the cooldown is over
  useEffect(() => {
    if (!key || error?.kind !== "rate-limit") return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(key, true), secondsLeft() * 1000 + 300);
    };
    schedule();
    const off = subscribeCooldown(schedule);
    return () => {
      clearTimeout(timer);
      off();
    };
  }, [key, error, run]);

  const refetch = useCallback(() => {
    if (key) void run(key, true);
  }, [key, run]);

  return { data, error, status, updatedAt, refetch, isLoading: status === "loading" };
}
