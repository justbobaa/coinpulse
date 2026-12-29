import type { Currency } from "../api/types";

const LOCALE: Record<Currency, string> = { usd: "en-US", ngn: "en-NG" };
const CODE: Record<Currency, string> = { usd: "USD", ngn: "NGN" };

export function formatPrice(value: number | null | undefined, currency: Currency) {
  if (value == null || !Number.isFinite(value)) return "–";
  const abs = Math.abs(value);
  const digits = currency === "ngn" ? (abs >= 100 ? 0 : 2) : abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
  return new Intl.NumberFormat(LOCALE[currency], {
    style: "currency",
    currency: CODE[currency],
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatCompact(value: number | null | undefined, currency: Currency) {
  if (value == null || !Number.isFinite(value)) return "–";
  return new Intl.NumberFormat(LOCALE[currency], {
    style: "currency",
    currency: CODE[currency],
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return "–";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatAgo(ts: number | undefined, now = Date.now()) {
  if (ts == null) return "";
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`;
}
