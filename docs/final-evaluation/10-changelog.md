# BreatheWise AI — Source Code Changelog

**Date:** 2026-11-29

## Dependencies & Configuration

- `package.json`, `package-lock.json`: Upgraded `zod` from `^3.24.4` to `^4.6.7` (resolving `GHSA-mrhx-c7xc-m3w5` -> `0` production advisories).
- `vite.config.ts`: Set `maxWorkers: 4`, added `lcov` coverage reporter, excluded type-only `src/types/**` from V8 coverage.
- `playwright.config.ts`: Isolated `webServer` on `http://127.0.0.1:4183` (`reuseExistingServer: false`, `workers: 1`), enabled Chrome channel fallback, failure screenshots, JSON + HTML reporters.
- `.github/workflows/ci.yml`: Added `timeout-minutes: 20`, `npm audit --omit=dev`, and coverage + Playwright artifact uploads.
- `public/robots.txt`: Added standard `Allow: /` crawler directive for Lighthouse SEO `100`.

## Source Code Modifications

- `src/data/fixtures/air-quality-fixtures.ts` & `src/services/air-quality/open-meteo-client.ts`: Added `referenceNow?: Date`, `getHourInTimezone`, and calibrated `unhealthy` scenario (`basePm25: 112`, `baseNo2: 42`) so scenarios are deterministic across all 24 hours.
- `src/services/storage/local-storage.ts`: Exported shared `CommuteModeSchema` and typed `FamilyProfileSchema` with `satisfies z.ZodType<FamilyProfile, FamilyProfile>` for Zod v4 + RHF resolver compatibility.
- `src/app/router/app-router.tsx`: Imported `DashboardPage` eagerly for `/` while keeping the 8 secondary routes lazy-loaded.
- `src/features/dashboard/dashboard-page.tsx`: Rendered `<PageHeader>` immediately during initial load (`isLoading`) and added `min-w-0` grid column wrappers.
- `src/features/impact-simulator/impact-sources-dialog.tsx` & `impact-simulator-page.tsx`: Extracted `ImpactSourcesDialog` and reused `CommuteModeSchema`.
- `src/components/shared/aqi-badge.tsx`, `src/app/layouts/app-shell.tsx`, `src/components/shared/page-header.tsx`, `src/components/shared/instrument-card.tsx`, `src/components/shared/smog-alert-panel.tsx`, `src/components/shared/pollutant-meter.tsx`, `src/components/shared/recommendation-card.tsx`, `src/features/routine-planner/routine-planner-page.tsx`: Fixed mobile `320px`/`390px` & `200%` text-zoom reflow, mobile header pill clipping (`compactOnMobile`), and `/planner` scrollable region accessibility; removed unused `src/components/charts/hourly-aqi-chart.tsx`.

## Test Suite Modifications

- `src/test/setup.ts`: Added `ResizeObserverMock` + `800x320` layout metrics for Recharts in JSDOM.
- Added/expanded `location-picker.test.tsx`, `app-router.test.tsx`, `use-hooks.test.ts`, `demo-scenarios.test.ts`, `recommendation-engine.test.ts`, `ai-providers.test.ts`, `settings-page.test.tsx`, `community-page.test.tsx`, `indoor-air-page.test.tsx`, `impact-simulator-page.test.tsx`, `routine-planner-page.test.tsx`, `assistant-page.test.tsx`, `sustainable-commute-page.test.tsx`, and `e2e/app.spec.ts`.
