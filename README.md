# Coinpulse

A live crypto market tracker with a dark neon glass interface, built to show how I handle a real, rate-limited public API in the browser.

**React 19, TypeScript, Vite, Tailwind CSS 4.** No chart library and no data-fetching library: the charts are hand-written SVG and the data layer is about 300 lines of plain TypeScript.

Data comes from the [CoinGecko](https://www.coingecko.com) public API (no key needed).

## What it does

- Top 100 coins by market cap, in **USD or Naira** (the choice is remembered)
- Featured coin panel with a 7-day line that draws itself in
- Inline 7-day sparklines on every row
- Search: instant over the top 100, and across the whole market when the top 100 has little to show
- Favourites, saved in the browser, including coins outside the top 100
- Detail drawer with an interactive chart (24h, 7d, 30d, 90d, 1y). Hover, touch or use the arrow keys to read exact prices
- Works from phone width up, keyboard friendly, respects reduced motion

## How the API is handled

The keyless CoinGecko API allows roughly **5 requests a minute per IP**, so the app is built around not asking twice.

| Concern | What it does | Where |
| --- | --- | --- |
| Few requests | One `/coins/markets` call returns prices *and* 7-day sparkline data for all 100 rows | `api/coingecko.ts` |
| Caching | Memory + `localStorage` with per-endpoint TTLs (60s markets, 5 min charts, 10 min search) | `api/cache.ts` |
| Stale while revalidate | Cached data shows instantly, even after a reload or while offline, and refreshes behind it | `hooks/useResource.ts` |
| De-duplication | Identical simultaneous requests share one network call. It is aborted only when every caller has left | `api/cache.ts` |
| Cancellation | `AbortController` on every request: changing coin, range, currency or search text cancels the old call | `hooks/useResource.ts` |
| Debounced search | 450 ms debounce; remote search runs only when the top 100 has fewer than 3 matches | `App.tsx` |
| Retry | Exponential backoff with jitter for network errors and 5xx. 4xx is never retried | `api/http.ts` |
| Rate limits | A 429 reads `Retry-After` (30s fallback), starts a shared cooldown, blocks further calls, shows a countdown, then retries by itself | `api/http.ts`, `api/cooldown.ts` |
| Background refresh | Every 60s, paused while the tab is hidden | `hooks/useResource.ts` |
| Honest UI states | Loading skeletons, empty states, an error banner that keeps showing the last good prices | `components/StatusBanner.tsx` |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the API layer and formatters
npm run typecheck
npm run build
```

## Deploy

It is a static Vite app. On Vercel, import the repo and keep the defaults (Framework: Vite, build `npm run build`, output `dist`).

## Structure

```
src/
  api/          http client, cache, cooldown, CoinGecko endpoints, types
  hooks/        useResource, useDebounce, useCooldown, useFavourites
  components/   Hero, CoinList, DetailPanel, PriceChart, Sparkline, ...
  lib/          number and date formatting
```

## Notes

- Free-plan rate limits are shared per IP, so on busy networks you may see the cooldown banner. That is the app working as designed.
- Prices are informational only.
