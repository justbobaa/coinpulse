import { useEffect, useRef } from "react";
import { fetchChart, keys, TTL } from "../api/coingecko";
import type { ChartPoint, ChartRange, Coin, Currency } from "../api/types";
import { useResource } from "../hooks/useResource";
import { formatCompact, formatPrice } from "../lib/format";
import { Change } from "./Change";
import { PriceChart } from "./PriceChart";

const RANGES: { value: ChartRange; label: string }[] = [
  { value: "1", label: "24h" },
  { value: "7", label: "7d" },
  { value: "30", label: "30d" },
  { value: "90", label: "90d" },
  { value: "365", label: "1y" },
];

interface Props {
  coin: Coin;
  currency: Currency;
  range: ChartRange;
  onRange: (r: ChartRange) => void;
  onClose: () => void;
  isFavourite: boolean;
  onToggleFavourite: () => void;
}

export function DetailPanel({ coin, currency, range, onRange, onClose, isFavourite, onToggleFavourite }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const chart = useResource<ChartPoint[]>({
    key: keys.chart(coin.id, currency, range),
    fetcher: (signal) => fetchChart(coin.id, currency, range, signal),
    ttlMs: TTL.chart,
  });

  const stats: [string, string][] = [
    ["Market cap", formatCompact(coin.market_cap, currency)],
    ["24h volume", formatCompact(coin.total_volume, currency)],
    ["24h high", formatPrice(coin.high_24h, currency)],
    ["24h low", formatPrice(coin.low_24h, currency)],
  ];

  return (
    <dialog
      ref={ref}
      aria-labelledby="detail-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-xl overflow-y-auto border-l border-white/10 bg-void/95 p-0 text-ink backdrop-blur-2xl motion-safe:animate-sheet"
    >
      <div className="relative p-5 sm:p-8">
        <div className="pointer-events-none absolute -top-20 right-0 size-72 rounded-full bg-magenta/15 blur-3xl" aria-hidden="true" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={coin.image} alt="" width={44} height={44} className="size-11 rounded-full" />
            <div>
              <h2 id="detail-title" className="font-display text-xl font-semibold">
                {coin.name}
              </h2>
              <p className="text-sm text-mute">
                {coin.symbol.toUpperCase()}
                {coin.market_cap_rank ? ` · Rank ${coin.market_cap_rank}` : ""}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onToggleFavourite}
              aria-pressed={isFavourite}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-cyan ${
                isFavourite ? "border-cyan/60 text-cyan shadow-glow-cyan" : "border-white/15 text-mute hover:text-ink"
              }`}
            >
              {isFavourite ? "Favourited" : "Favourite"}
            </button>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Close"
              className="grid size-10 place-items-center rounded-full border border-white/15 text-mute hover:text-ink focus-visible:outline-2 focus-visible:outline-cyan"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <p className="font-display text-3xl font-semibold tracking-tight">{formatPrice(coin.current_price, currency)}</p>
          <span className="text-sm text-mute">
            24h <Change value={coin.price_change_percentage_24h} />
          </span>
          <span className="text-sm text-mute">
            7d <Change value={coin.price_change_percentage_7d_in_currency} />
          </span>
        </div>

        <div role="group" aria-label="Chart range" className="relative mt-6 inline-flex rounded-full border border-white/10 p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={r.value === range}
              onClick={() => onRange(r.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-cyan ${
                r.value === range ? "bg-white/12 text-cyan" : "text-mute hover:text-ink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="glass relative mt-4 min-h-72 rounded-3xl p-4 sm:p-6">
          {chart.data ? (
            <div className={chart.status === "refreshing" ? "opacity-70 transition-opacity" : ""}>
              <PriceChart key={`${coin.id}-${currency}-${range}`} points={chart.data} currency={currency} range={range} name={coin.name} />
            </div>
          ) : chart.error ? (
            <div role="alert" className="grid min-h-60 place-content-center gap-3 text-center">
              <p className="text-sm">
                {chart.error.kind === "rate-limit"
                  ? "Too many requests to CoinGecko. The chart will load by itself in a moment."
                  : "The chart didn't load."}
              </p>
              <button
                type="button"
                onClick={chart.refetch}
                className="mx-auto rounded-full border border-white/20 px-4 py-1.5 text-sm font-semibold hover:border-cyan hover:text-cyan focus-visible:outline-2 focus-visible:outline-cyan"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="grid min-h-60 place-items-center" role="status" aria-label="Loading chart">
              <div className="size-8 animate-spin rounded-full border-2 border-cyan/25 border-t-cyan" />
            </div>
          )}
        </div>

        <dl className="relative mt-6 grid grid-cols-2 gap-3">
          {stats.map(([k, v]) => (
            <div key={k} className="glass rounded-2xl px-4 py-3">
              <dt className="text-xs text-mute">{k}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
