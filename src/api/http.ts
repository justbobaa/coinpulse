import { ApiError, isAbort } from "./errors";
import { DEFAULT_COOLDOWN_SECONDS, secondsLeft, startCooldown } from "./cooldown";

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(new ApiError("aborted", "Request cancelled"));
      },
      { once: true },
    );
  });

export interface FetchOptions {
  signal?: AbortSignal;
  retries?: number;
  baseDelayMs?: number;
}

export async function getJson<T>(url: string, opts: FetchOptions = {}): Promise<T> {
  const { signal, retries = 2, baseDelayMs = 600 } = opts;

  const wait = secondsLeft();
  if (wait > 0) {
    throw new ApiError("rate-limit", "Rate limit active. Waiting before the next request.", { retryAfter: wait });
  }

  let lastError: ApiError | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal, headers: { accept: "application/json" } });

      if (res.status === 429) {
        const header = Number(res.headers.get("retry-after"));
        const seconds = Number.isFinite(header) && header > 0 ? header : DEFAULT_COOLDOWN_SECONDS;
        startCooldown(seconds);
        throw new ApiError("rate-limit", "CoinGecko rate limit reached.", { status: 429, retryAfter: seconds });
      }
      if (res.status >= 500) throw new ApiError("server", `CoinGecko is having trouble (${res.status}).`, { status: res.status });
      if (!res.ok) throw new ApiError("client", `Request failed (${res.status}).`, { status: res.status });

      return (await res.json()) as T;
    } catch (e) {
      if (isAbort(e)) throw new ApiError("aborted", "Request cancelled");

      const err =
        e instanceof ApiError
          ? e
          : new ApiError("network", "Could not reach CoinGecko. Check your connection.");

      lastError = err;
      const retryable = err.kind === "network" || err.kind === "server";
      if (!retryable || attempt === retries) throw err;

      const delay = baseDelayMs * 2 ** attempt + Math.random() * 250;
      await sleep(delay, signal);
    }
  }
  throw lastError ?? new ApiError("network", "Request failed");
}
