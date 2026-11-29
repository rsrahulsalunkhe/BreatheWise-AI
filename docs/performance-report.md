# BreatheWise AI — Performance & Efficiency Report

**Date:** 2026-11-27  
**Efficiency Score:** **`94 / 100`** (Target: `95 / 100`, Gap: `-1`, Status: **Strong**)

---

## 1. Rubric Breakdown

| Criterion                          | Max | Score | Verified Evidence & Notes                                                                                                                                                                                                                                                                                                               |
| ---------------------------------- | --: | ----: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial bundle optimization        |  15 |    15 | Production build (`tsc -b && vite build` in `4.27s`) produces **`148.45 kB` gzip initial JS** (`index` `108.16 kB` + `react-vendor` `15.12 kB` + `query-vendor` `25.17 kB`) + `7.10 kB` gzip CSS (`34.28 kB` raw), well under the `250 kB` / `150 kB` targets.                                                                          |
| Application loading performance    |  15 |    11 | Executed 3 Chrome lab Web Vitals runs against `vite preview` (`1280x800`): median **FCP `280 ms`** (`<=1.8s`), **LCP `632 ms`** (`<=2.5s`), **CLS `0.0295`** (`<=0.1` and `<=0.05` stretch), **0 console errors**. Standalone `lighthouse` CLI (`Performance 95+`, TBT `<=200ms`, mobile CPU throttling) is not installed locally (-4). |
| API caching and request management |  15 |    15 | TanStack Query caching, `AbortSignal` timeouts/cancellation (`open-meteo-client.ts:153-156`), and 300ms search debouncing (`location-picker.tsx:27`).                                                                                                                                                                                   |
| Rendering efficiency               |  10 |     9 | Memoized context (`app-state-context.tsx`), isolated route chunks, zero console/Recharts errors; `impact-simulator-page.tsx` (`600` lines) could isolate calculation/chart sub-components (-1).                                                                                                                                         |
| Lazy loading and code splitting    |  15 |    15 | All 9 routes lazy-loaded in `src/app/router/app-router.tsx:6-16`; `ForecastChart` lazy-loaded in `dashboard-page.tsx:10-12`, isolating `charts-vendor` (`406.59 kB` raw / `111.21 kB` gzip).                                                                                                                                            |
| Asset optimization                 |  10 |    10 | Compact CSS (`7.10 kB` gzip), vector `favicon.svg` (`357 B`), tree-shaken `lucide-react` icons.                                                                                                                                                                                                                                         |
| AI resource management             |  10 |    10 | Zero auto-downloads; explicit user opt-in, `AbortController` cancellation, 25s timeout, and `session.destroy()` cleanup (`browser-native-provider.ts:210-225`).                                                                                                                                                                         |
| Offline and low-network resilience |  10 |     9 | Versioned SW (`public/sw.js`, `breathewise-shell-v1`) excluding Open-Meteo API hosts + deterministic 6-scenario offline fixtures; lazy routes unvisited before going offline require prior visit/cache (-1).                                                                                                                            |

---

## 2. Laboratory Metrics vs. Field Metrics

| Metric                       |    Run 1 |    Run 2 |    Run 3 |         Median |              Internal Target | Scope                                                 |
| ---------------------------- | -------: | -------: | -------: | -------------: | ---------------------------: | ----------------------------------------------------- |
| FCP                          | `676 ms` | `248 ms` | `280 ms` |   **`280 ms`** |                 `<= 1800 ms` | Lab (Chrome desktop via Playwright + `vite preview`)  |
| LCP                          | `760 ms` | `596 ms` | `632 ms` |   **`632 ms`** |                 `<= 2500 ms` | Lab (Chrome desktop via Playwright + `vite preview`)  |
| CLS                          | `0.0235` | `0.0295` | `0.0295` |   **`0.0295`** | `<= 0.1` (`<= 0.05` stretch) | Lab (Chrome desktop via Playwright + `vite preview`)  |
| Console / Page Errors        |      `0` |      `0` |      `0` |        **`0`** |                          `0` | Verified                                              |
| TBT / Lighthouse / Field INP |        — |        — |        — | **Unverified** |           `95+` / `<= 200ms` | `lighthouse` CLI unavailable & no RUM field telemetry |
