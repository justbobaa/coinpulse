import { useEffect, useState } from "react";
import type { ApiError } from "../api/errors";
import { formatAgo } from "../lib/format";

interface Props {
  error: ApiError | null;
  cooldown: number;
  hasData: boolean;
  updatedAt?: number;
  refreshing: boolean;
  onRetry: () => void;
}

export function useNow(intervalMs = 5000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function message(error: ApiError | null, cooldown: number) {
  if (cooldown > 0 || error?.kind === "rate-limit")
    return `CoinGecko's free plan limits how often we can ask for prices. Retrying in ${Math.max(cooldown, 1)}s.`;
  if (error?.kind === "network") return "Can't reach CoinGecko. Check your connection.";
  if (error?.kind === "server") return "CoinGecko is having trouble right now.";
  return error?.message ?? "";
}

export function StatusBanner({ error, cooldown, hasData, updatedAt, refreshing, onRetry }: Props) {
  const now = useNow();
  const problem = error || cooldown > 0;

  if (!problem) {
    return (
      <p className="flex items-center gap-2 text-sm text-mute" role="status">
        <span
          className={`size-2 rounded-full bg-gain shadow-[0_0_10px_var(--color-gain)] ${refreshing ? "motion-safe:animate-pulse" : ""}`}
          aria-hidden="true"
        />
        {refreshing ? "Updating prices" : updatedAt ? `Prices updated ${formatAgo(updatedAt, now)}` : "Connected"}
      </p>
    );
  }

  return (
    <div
      role="alert"
      className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl border-loss/40 px-4 py-3 text-sm"
    >
      <p>
        {message(error, cooldown)}
        {hasData && updatedAt ? <span className="text-mute"> Showing prices from {formatAgo(updatedAt, now)}.</span> : null}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={cooldown > 0}
        className="rounded-full border border-white/20 px-4 py-1.5 font-semibold transition enabled:hover:border-cyan enabled:hover:text-cyan disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan"
      >
        {cooldown > 0 ? `Retry in ${cooldown}s` : "Retry now"}
      </button>
    </div>
  );
}
