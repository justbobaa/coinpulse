import { dedupe, put } from "./cache";
import { getJson } from "./http";
import type { ChartPoint, ChartRange, Coin, Currency, SearchHit } from "./types";

const BASE = "https://api.coingecko.com/api/v3";

export const TTL = {
  markets: 60_000,
  chart: 5 * 60_000,
  search: 10 * 60_000,
} as const;

export const keys = {
  markets: (c: Currency) => `markets:${c}`,
  byIds: (c: Currency, ids: string[]) => `byids:${c}:${[...ids].sort().join(",")}`,
  chart: (id: string, c: Currency, d: ChartRange) => `chart:${id}:${c}:${d}`,
  search: (q: string) => `search:${q.trim().toLowerCase()}`,
};

const qs = (p: Record<string, string | number | boolean>) =>
  new URLSearchParams(Object.entries(p).map(([k, v]) => [k, String(v)])).toString();

async function through<T>(key: string, url: string, signal?: AbortSignal): Promise<T> {
  return dedupe(
    key,
    async (s) => {
      const data = await getJson<T>(url, { signal: s });
      put(key, data);
      return data;
    },
    signal,
  );
}

export const fetchMarkets = (currency: Currency, signal?: AbortSignal) =>
  through<Coin[]>(
    keys.markets(currency),
    `${BASE}/coins/markets?${qs({
      vs_currency: currency,
      order: "market_cap_desc",
      per_page: 100,
      page: 1,
      sparkline: true,
      price_change_percentage: "24h,7d",
    })}`,
    signal,
  );

export const fetchCoinsByIds = (currency: Currency, ids: string[], signal?: AbortSignal) =>
  through<Coin[]>(
    keys.byIds(currency, ids),
    `${BASE}/coins/markets?${qs({
      vs_currency: currency,
      ids: ids.join(","),
      sparkline: true,
      price_change_percentage: "24h,7d",
    })}`,
    signal,
  );

interface MarketChartResponse {
  prices: [number, number][];
}

export async function fetchChart(id: string, currency: Currency, days: ChartRange, signal?: AbortSignal) {
  const key = keys.chart(id, currency, days);
  return dedupe<ChartPoint[]>(
    key,
    async (s) => {
      const raw = await getJson<MarketChartResponse>(
        `${BASE}/coins/${encodeURIComponent(id)}/market_chart?${qs({ vs_currency: currency, days })}`,
        { signal: s },
      );
      const points = downsample(
        raw.prices.map(([t, p]) => ({ t, p })),
        240,
      );
      put(key, points);
      return points;
    },
    signal,
  );
}

interface SearchResponse {
  coins: SearchHit[];
}

export const fetchSearch = (query: string, signal?: AbortSignal) =>
  through<SearchResponse>(keys.search(query), `${BASE}/search?${qs({ query: query.trim() })}`, signal).then((r) =>
    r.coins.slice(0, 8),
  );

export function downsample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const step = items.length / max;
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(items[Math.floor(i * step)]);
  out.push(items[items.length - 1]);
  return out;
}
