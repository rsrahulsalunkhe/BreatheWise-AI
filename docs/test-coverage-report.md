# BreatheWise AI — Test & Coverage Report

**Date:** 2026-11-27  
**Testing Score:** **`92 / 100`** (Target: `95 / 100`, Gap: `-3`, Status: **Strong**)

---

## 1. Rubric Breakdown

| Criterion                                | Max | Score | Verified Evidence & Notes                                                                                                                                                                                                                                                                             |
| ---------------------------------------- | --: | ----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit testing                             |  20 |    20 | All unit suites pass (`aqi`, `emissions-calculator`, `exposure-calculator`, `indoor-advisor`, `recommendation-engine` Scenarios A–D, `routine-scheduler`, `demo-scenarios` 26/26 across 24h & timezones, `open-meteo-client`, `geocoding-client`, `ai-providers`, `local-storage`, `utils`, `hooks`). |
| Integration testing                      |  15 |    15 | All 9 feature routes, `AppShell`, `AppRouter`, and feedback state views verified with React Testing Library.                                                                                                                                                                                          |
| End-to-end testing                       |  20 |    20 | `npm.cmd run test:e2e` passed **15/15 tests (`1.7m`)** across all 9 routes, 4 viewports (`1280x800`, `768x1024`, `390x844`, `320x640`), dark theme, keyboard Tab focus, and 12-step offline journey.                                                                                                  |
| Test coverage                            |  15 |     9 | V8 Coverage (`task-1071`): **Statements `92.91%`** (`>=90%`), **Lines `92.91%`** (`>=90%`), **Branches `75.08%`** (below `85%` min, -3), **Functions `66.53%`** (below `90%` min due to inline JSX handlers in `src/features/*` and `hourly-aqi-chart.tsx` unused barrel at `0%`, -3).                |
| Edge-case testing                        |  10 |    10 | Exact US AQI boundaries (`0..301+`), midnight routine & timezone transitions, occupancy clamping, zero-baseline emissions, and 24-hour fixtures verified.                                                                                                                                             |
| Error and failure testing                |  10 |    10 | HTTP 429, malformed JSON, `api_unavailable`, geolocation denial, quota/corrupt `localStorage`, and invalid AI output fallback tested.                                                                                                                                                                 |
| Test maintainability and reproducibility |  10 |     8 | Deterministic `referenceNow?: Date` fixtures cleanly pass in `11.43s–18.74s` with `maxWorkers: 4`; JSON + HTML + LCOV coverage outputs enabled (-2 minor: `location-picker.tsx` at `65.73%` lines).                                                                                                   |

---

## 2. Executed Test Commands & V8 Coverage Highlights

- **`npm.cmd run test`:** `25 passed (25)` files, `90 passed (90)` tests (`18.74s`, `0` failed, `0` skipped).
- **`npm.cmd run test:coverage`:** `25 passed (25)` files, `90 passed (90)` tests (`11.43s`):
  - **All files:** `92.91%` Stmts | `75.08%` Branch | `66.53%` Funcs | `92.91%` Lines
  - `src/domain/air-quality/aqi.ts`: `98.9%` Lines, `86.44%` Branch, `100%` Funcs
  - `src/domain/emissions/emissions-calculator.ts`: `96.58%` Lines, `88%` Branch, `100%` Funcs
  - `src/domain/recommendations/`: `95.73%` Lines, `78.62%` Branch, `100%` Funcs
  - `src/domain/exposure/`: `94.87%` Lines, `69.64%` Branch, `100%` Funcs
  - `src/services/ai/`: `90.66%` Lines, `83.18%` Branch, `88.88%` Funcs
  - `src/services/storage/local-storage.ts`: `96.19%` Lines, `77.27%` Branch, `100%` Funcs
  - `src/lib/`: `100%` Stmts / Branch / Funcs / Lines
- **`npm.cmd run test:e2e`:** `15 passed (1.7m)` in Chrome via Playwright + `@axe-core/playwright`.
