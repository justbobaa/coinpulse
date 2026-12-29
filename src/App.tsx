import { useEffect, useMemo, useState } from "react";
import { fetchCoinsByIds, fetchMarkets, fetchSearch, keys, TTL } from "./api/coingecko";
import type { ChartRange, Coin, Currency, SearchHit } from "./api/types";
import { CoinList, ListHeader } from "./components/CoinList";
import { CurrencyToggle } from "./components/CurrencyToggle";
import { DetailPanel } from "./components/DetailPanel";
import { Hero } from "./components/Hero";
import { SearchBox } from "./components/SearchBox";
import { StatusBanner } from "./components/StatusBanner";
import { useCooldown } from "./hooks/useCooldown";
import { useDebounce } from "./hooks/useDebounce";
import { useFavourites } from "./hooks/useFavourites";
import { useResource } from "./hooks/useResource";

type View = "all" | "favourites";

function loadCurrency(): Currency {
  try {
    return localStorage.getItem("coinpulse:currency") === "ngn" ? "ngn" : "usd";
  } catch {
    return "usd";
  }
}

function Skeleton() {
  return (
    <div className="glass divide-y divide-white/[0.06] rounded-3xl" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-6 py-4">
          <div className="size-8 rounded-full bg-white/10 motion-safe:animate-pulse" />
          <div className="h-4 w-32 rounded bg-white/10 motion-safe:animate-pulse" />
          <div className="ml-auto h-4 w-20 rounded bg-white/10 motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [currency, setCurrency] = useState<Currency>(loadCurrency);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [range, setRange] = useState<ChartRange>("7");
  const favs = useFavourites();
  const cooldown = useCooldown();

  useEffect(() => {
    try {
      localStorage.setItem("coinpulse:currency", currency);
    } catch {
      /* ignore */
    }
  }, [currency]);

  // 1) the market list: one call, refreshed every minute while the tab is visible
  const markets = useResource<Coin[]>({
    key: keys.markets(currency),
    fetcher: (s) => fetchMarkets(currency, s),
    ttlMs: TTL.markets,
    refreshMs: 60_000,
  });

  const q = query.trim().toLowerCase();
  const debouncedQ = useDebounce(q, 450);
  const top = markets.data;

  const localMatches = useMemo(
    () => (q && top ? top.filter((c) => c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)) : []),
    [q, top],
  );

  // 2) search the wider market only when the top 100 has little to show (saves rate limit)
  const wantRemote = debouncedQ.length >= 2 && debouncedQ === q && localMatches.length < 3;
  const search = useResource<SearchHit[]>({
    key: wantRemote ? keys.search(debouncedQ) : null,
    fetcher: (s) => fetchSearch(debouncedQ, s),
    ttlMs: TTL.search,
  });

  // 3) coins we need that are not in the top 100: favourites and search hits
  const extraIds = useMemo(() => {
    if (!top) return [];
    const inTop = new Set(top.map((c) => c.id));
    const want = new Set<string>(favs.ids);
    if (wantRemote) search.data?.forEach((h) => want.add(h.id));
    return [...want].filter((id) => !inTop.has(id)).slice(0, 25);
  }, [top, favs.ids, wantRemote, search.data]);

  const extra = useResource<Coin[]>({
    key: extraIds.length ? keys.byIds(currency, extraIds) : null,
    fetcher: (s) => fetchCoinsByIds(currency, extraIds, s),
    ttlMs: TTL.markets,
  });

  const byId = useMemo(() => {
    const m = new Map<string, Coin>();
    (top ?? []).forEach((c) => m.set(c.id, c));
    (extra.data ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [top, extra.data]);

  const shown: Coin[] = useMemo(() => {
    if (q) {
      const seen = new Set(localMatches.map((c) => c.id));
      const remote = (search.data ?? []).map((h) => byId.get(h.id)).filter((c): c is Coin => !!c && !seen.has(c.id));
      const fromExtra = (extra.data ?? []).filter(
        (c) => (c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)) && !seen.has(c.id),
      );
      const merged = [...localMatches, ...remote, ...fromExtra];
      return merged.filter((c, i) => merged.findIndex((x) => x.id === c.id) === i);
    }
    if (view === "favourites") return favs.ids.map((id) => byId.get(id)).filter((c): c is Coin => !!c);
    return top ?? [];
  }, [q, view, localMatches, search.data, extra.data, byId, favs.ids, top]);

  const searching = !!q && (q !== debouncedQ || search.status === "loading");
  const openCoin = openId ? byId.get(openId) : undefined;

  return (
    <div className="relative isolate min-h-screen overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
        <div className="absolute -left-40 top-0 size-[34rem] rounded-full bg-cyan/10 blur-[120px]" />
        <div className="absolute -right-40 top-1/3 size-[34rem] rounded-full bg-magenta/10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="mr-auto flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight">
            <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
              <path d="M4 18h6l3-9 5 15 3-8h7" fill="none" stroke="var(--color-cyan)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 4px var(--color-cyan))" }} />
            </svg>
            Coinpulse
          </h1>
          <div className="order-last w-full sm:order-none sm:w-80">
            <SearchBox value={query} onChange={setQuery} busy={searching} />
          </div>
          <CurrencyToggle value={currency} onChange={setCurrency} />
        </header>

        <main className="mt-6 space-y-6 sm:mt-8">
          {top?.[0] && !q && <Hero coin={top[0]} currency={currency} onOpen={setOpenId} />}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="List view" className="flex gap-1 rounded-full border border-white/10 p-1">
              {(
                [
                  ["all", "Top 100"],
                  ["favourites", `Favourites (${favs.ids.length})`],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v && !q}
                  onClick={() => {
                    setView(v);
                    setQuery("");
                  }}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-cyan ${
                    view === v && !q ? "bg-white/12 text-cyan" : "text-mute hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <StatusBanner
              error={markets.error}
              cooldown={cooldown}
              hasData={!!top}
              updatedAt={markets.updatedAt}
              refreshing={markets.status === "refreshing" || markets.status === "loading"}
              onRetry={markets.refetch}
            />
          </div>

          {!top && markets.isLoading && <Skeleton />}

          {!top && markets.error && (
            <div className="glass grid place-items-center gap-2 rounded-3xl px-6 py-16 text-center">
              <p className="font-display text-lg">No prices yet</p>
              <p className="max-w-sm text-sm text-mute">
                We couldn't load the market. It retries by itself, or you can use the button above.
              </p>
            </div>
          )}

          {top && shown.length > 0 && (
            <div>
              <ListHeader />
              <CoinList
                coins={shown}
                currency={currency}
                isFavourite={favs.has}
                onToggleFavourite={favs.toggle}
                onOpen={setOpenId}
              />
            </div>
          )}

          {top && shown.length === 0 && (
            <div className="glass grid place-items-center gap-2 rounded-3xl px-6 py-16 text-center" role="status">
              {q ? (
                searching ? (
                  <p className="text-sm text-mute">Searching the whole market for “{query.trim()}”.</p>
                ) : (
                  <>
                    <p className="font-display text-lg">No coin matches “{query.trim()}”</p>
                    <p className="text-sm text-mute">Try the full name or the ticker, like “sol”.</p>
                  </>
                )
              ) : (
                <>
                  <p className="font-display text-lg">No favourites yet</p>
                  <p className="max-w-xs text-sm text-mute">Tap the star next to any coin and it will be waiting here.</p>
                </>
              )}
            </div>
          )}
        </main>

        <footer className="mt-12 text-center text-xs text-mute">
          Market data from{" "}
          <a href="https://www.coingecko.com" className="underline underline-offset-2 hover:text-cyan" target="_blank" rel="noreferrer">
            CoinGecko
          </a>
          . Prices are for information only.
        </footer>
      </div>

      {openCoin && (
        <DetailPanel
          key={openCoin.id}
          coin={openCoin}
          currency={currency}
          range={range}
          onRange={setRange}
          onClose={() => setOpenId(null)}
          isFavourite={favs.has(openCoin.id)}
          onToggleFavourite={() => favs.toggle(openCoin.id)}
        />
      )}
    </div>
  );
}
