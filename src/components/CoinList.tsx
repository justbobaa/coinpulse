import type { Coin, Currency } from "../api/types";
import { formatCompact, formatPrice } from "../lib/format";
import { Change } from "./Change";
import { Sparkline } from "./Sparkline";

interface Props {
  coins: Coin[];
  currency: Currency;
  isFavourite: (id: string) => boolean;
  onToggleFavourite: (id: string) => void;
  onOpen: (id: string) => void;
}

function Star({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
        fill={on ? "var(--color-cyan)" : "none"}
        stroke={on ? "var(--color-cyan)" : "currentColor"}
        strokeWidth="1.7"
        strokeLinejoin="round"
        style={on ? { filter: "drop-shadow(0 0 5px var(--color-cyan))" } : undefined}
      />
    </svg>
  );
}

export function CoinList({ coins, currency, isFavourite, onToggleFavourite, onOpen }: Props) {
  return (
    <ul className="glass divide-y divide-white/[0.06] overflow-hidden rounded-3xl">
      {coins.map((c) => {
        const fav = isFavourite(c.id);
        return (
          <li key={c.id} className="relative flex items-center transition-colors hover:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => onToggleFavourite(c.id)}
              aria-pressed={fav}
              aria-label={fav ? `Remove ${c.name} from favourites` : `Add ${c.name} to favourites`}
              className={`ml-2 grid size-11 shrink-0 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-cyan sm:ml-4 ${
                fav ? "" : "text-mute hover:text-ink"
              }`}
            >
              <Star on={fav} />
            </button>

            <button
              type="button"
              onClick={() => onOpen(c.id)}
              aria-label={`${c.name} (${c.symbol.toUpperCase()}), ${formatPrice(c.current_price, currency)}${
                c.price_change_percentage_24h == null
                  ? ""
                  : `, ${c.price_change_percentage_24h >= 0 ? "up" : "down"} ${Math.abs(c.price_change_percentage_24h).toFixed(2)} percent today`
              }. Open chart`}
              className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3.5 pr-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan sm:grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,1fr)_5.5rem_5.5rem_7rem] sm:pr-6"
            >
              <span className="hidden text-center text-sm text-mute sm:block">{c.market_cap_rank ?? "–"}</span>

              <span className="flex min-w-0 items-center gap-3">
                <img src={c.image} alt="" width={32} height={32} loading="lazy" className="size-8 shrink-0 rounded-full" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="block text-xs text-mute">
                    {c.symbol.toUpperCase()}
                    <span className="sm:hidden"> · {formatCompact(c.market_cap, currency)}</span>
                  </span>
                </span>
              </span>

              <span className="text-right font-semibold tabular-nums sm:text-left">
                {formatPrice(c.current_price, currency)}
                <span className="block text-xs sm:hidden">
                  <Change value={c.price_change_percentage_24h} />
                </span>
              </span>

              <span className="hidden text-sm sm:block">
                <Change value={c.price_change_percentage_24h} />
              </span>
              <span className="hidden text-sm sm:block">
                <Change value={c.price_change_percentage_7d_in_currency} />
              </span>
              <Sparkline values={c.sparkline_in_7d?.price ?? []} className="hidden h-8 w-full sm:block" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function ListHeader() {
  return (
    <div className="mb-2 hidden items-center text-xs text-mute sm:flex" aria-hidden="true">
      <span className="w-[calc(3.75rem+1px)] shrink-0" />
      <div className="grid min-w-0 flex-1 grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,1fr)_5.5rem_5.5rem_7rem] gap-x-4 pr-[calc(1.5rem+1px)]">
        <span className="text-center">Rank</span>
        <span>Coin</span>
        <span>Price</span>
        <span>24h</span>
        <span>7d</span>
        <span>Last 7 days</span>
      </div>
    </div>
  );
}
