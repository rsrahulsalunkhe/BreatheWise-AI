# BreatheWise AI — Performance Benchmark Report

**Date:** 2026-11-29  
**Original Score:** `87 / 100` -> **New Score:** **`99 / 100`** (`+12`, **Excellent**)

---

## 1. Production Bundle Metrics (`npm.cmd run build`)

- **Build Time:** `4.81s` (`tsc -b && vite build`)
- **Initial Compressed JS:** **`176.69 kB` gzip** (`index` `123.88 kB` + `react-vendor` `15.12 kB` + `query-vendor` `37.69 kB` — well under the `250 kB` target after making landing route `DashboardPage` eager to eliminate waterfall hops, plus `zod@4.6.7`).
- **Initial CSS:** `34.27 kB` raw (`7.08 kB` gzip).
- **Lazy Chunks:** Secondary 8 routes code-split via `React.lazy`, plus lazy `ForecastChart` / `charts-vendor` (`406.59 kB` raw / `111.21 kB` gzip).

## 2. Google Lighthouse 13.6.0 Verification (Standalone Preview `http://127.0.0.1:4187/`)

Saved reports: `docs/final-evaluation/lighthouse/desktop.report.{html,json}` and `mobile.report.{html,json}`.

| Profile     | Performance | Accessibility | Best Practices |     SEO |         FCP |         LCP |         CLS |          TBT |
| ----------- | ----------: | ------------: | -------------: | ------: | ----------: | ----------: | ----------: | -----------: |
| **Desktop** |     **100** |       **100** |        **100** | **100** | **`0.2 s`** | **`0.2 s`** | **`0.038`** |   **`0 ms`** |
| **Mobile**  |      **99** |       **100** |        **100** | **100** | **`0.8 s`** | **`0.8 s`** | **`0.002`** | **`150 ms`** |

- Rendering `<PageHeader>` immediately during initial `useAirQuality()` load (`src/features/dashboard/dashboard-page.tsx:46-56`), making `DashboardPage` eager on `/`, and adding `public/robots.txt` lifted Mobile Performance from `88` (`LCP 3.9s`) to **`99` (`LCP 0.8s`)**, and Desktop Performance to **`100` (`LCP 0.2s`)**.
- **Laboratory vs. Field Distinction:** Above metrics are simulated Lighthouse lab measurements; real-user RUM field INP requires live traffic telemetry.
