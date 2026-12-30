import type { Coin, Currency } from "../api/types";
import { formatCompact, formatPrice } from "../lib/format";
import { Change } from "./Change";
import { Sparkline } from "./Sparkline";

interface Props {
  coin: Coin;
  currency: Currency;
  onOpen: (id: string) => void;
}

export function Hero({ coin, currency, onOpen }: Props) {
  const spark = coin.sparkline_in_7d?.price ?? [];
  return (
    <section aria-label={`${coin.name} price`} className="glass relative overflow-hidden rounded-[2rem] p-6 sm:p-10">
      <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-magenta/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 size-96 rounded-full bg-cyan/15 blur-3xl" aria-hidden="true" />

      <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center">
        <div>
          <div className="flex items-center gap-3">
            <img src={coin.image} alt="" width={40} height={40} className="size-10 rounded-full" />
            <h2 className="text-lg font-semibold">
              {coin.name} <span className="font-medium text-mute">{coin.symbol.toUpperCase()}</span>
            </h2>
          </div>
          <p className="mt-5 break-words font-display text-4xl font-semibold leading-none tracking-tight sm:text-6xl lg:text-5xl">
            {formatPrice(coin.current_price, currency)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <span className="text-mute">
              24h <Change value={coin.price_change_percentage_24h} />
            </span>
            <span className="text-mute">
              7d <Change value={coin.price_change_percentage_7d_in_currency} />
            </span>
            <span className="text-mute">
              Market cap <b className="font-semibold text-ink">{formatCompact(coin.market_cap, currency)}</b>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpen(coin.id)}
            className="mt-7 rounded-full bg-gradient-to-r from-cyan to-magenta px-6 py-3 text-sm font-bold text-void shadow-glow-cyan transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
          >
            View {coin.name} chart
          </button>
        </div>

        <div className="h-44 sm:h-56" role="img" aria-label={`${coin.name} price over the last 7 days`}>
          <Sparkline values={spark} animate glow fill strokeWidth={2.6} className="size-full" />
        </div>
      </div>
    </section>
  );
}
