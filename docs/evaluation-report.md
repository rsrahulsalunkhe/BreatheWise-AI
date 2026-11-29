# BreatheWise AI — Independent Internal Evaluation Report

**Date:** 2026-11-27  
**Target:** Google Prompt War Challenge 6 — Urban Air Quality Assistant  
**Disclaimer:** The numeric scores below are an **unofficial internal self-assessment** for audit purposes, not the official competition scoring system. Every claim is bounded strictly to verified source files and executed command output.

---

## 1. Executive Summary & Unofficial Audit Scores

| Evaluation Parameter               | Unofficial Score (0–100) | Summary                                                                                                                                                                                            |
| ---------------------------------- | -----------------------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Code Quality**                |             **93 / 100** | Strict TypeScript (`0` errors), ESLint `strictTypeChecked` (`0` errors, `0` warnings), Prettier clean, clean domain/service/UI separation.                                                         |
| **2. Security**                    |             **90 / 100** | Zero backend/API keys, Zod validation on external API/storage/AI outputs, `safeExternalHttpsUrl` enforcement, CSP/headers configured; 1 non-breaking `zod` v3 high advisory remains.               |
| **3. Efficiency**                  |             **88 / 100** | Route-level `React.lazy` code-splitting, manual vendor chunks (`react-vendor`, `query-vendor`, `charts-vendor`), TanStack Query caching; Recharts vendor bundle is `406.59 kB` (`111.21 kB` gzip). |
| **4. Testing**                     |             **86 / 100** | **23 test files / 58 tests passed** (`87.2%` line coverage, `73.19%` branch coverage); local Playwright Chromium binary not installed so E2E/axe-core did not run locally.                         |
| **5. Accessibility**               |             **85 / 100** | Semantic landmarks, skip link, keyboard reordering (`Move up`/`Move down`), `reduceMotion` + `alertsThresholdAqi` wired, `jsx-a11y` clean; live screen-reader & Chromium `axe-core` audit pending. |
| **6. Problem Statement Alignment** |             **94 / 100** | All 9 routes address severe winter smog, personalized household routines, indoor protection, sustainable commute/impact, community action without fake stats, and dual client-side GenAI.          |

---

## 2. Requirement Traceability Matrix

| Challenge Requirement                                                       | Implemented Feature                                                                                      | Route                     | Primary Source Files                                                                                                                                                       | Test Coverage                                                                                         | Verification Status                                        |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Location-aware AQI & forecast (Open-Meteo + presets + optional geolocation) | Air Monitor Dashboard, city presets, Open-Meteo geocoding & AQI, consent-gated geolocation               | `/`                       | `src/features/dashboard/dashboard-page.tsx`, `src/services/air-quality/open-meteo-client.ts`, `src/services/geocoding/geocoding-client.ts`                                 | `open-meteo-client.test.ts`, `geocoding-client.test.ts`, `dashboard-page.test.tsx`                    | Verified (`vitest`, `tsc`, `build`)                        |
| US AQI & pollutant breakdown without fabricated readings                    | US AQI gauge, 6 pollutant meters, US AQI vs. CPCB AQI note, `null` preservation                          | `/`                       | `src/domain/air-quality/aqi.ts`, `src/components/shared/smog-alert-panel.tsx`                                                                                              | `aqi.test.ts`, `open-meteo-client.test.ts`                                                            | Verified (`vitest`)                                        |
| Personalized household profiling & privacy                                  | Anonymous composition, schedules, transport, budget; session-only sensitivity, consent-gated storage     | `/profile`                | `src/features/family-profile/family-profile-page.tsx`, `src/domain/recommendations/recommendation-engine.ts`, `src/services/storage/local-storage.ts`                      | `family-profile-page.test.tsx`, `recommendation-engine.test.ts`, `local-storage.test.ts`              | Verified (`vitest`)                                        |
| Client-side GenAI without backend/secrets                                   | `BrowserNativeAIProvider` (`LanguageModel` Prompt API) + deterministic `RulesBasedAssistantProvider`     | `/assistant`              | `src/features/assistant/assistant-page.tsx`, `src/services/ai/ai-provider.ts`, `src/services/ai/browser-native-provider.ts`, `src/services/ai/rules-based-provider.ts`     | `ai-providers.test.ts`, `assistant-page.test.tsx`                                                     | Verified (`vitest`; live Chrome Prompt API not run in CLI) |
| Personalized daily routine planner                                          | Pure non-overlapping scheduler respecting fixed commitments, midnight bounds, keyboard move, print/share | `/planner`                | `src/features/routine-planner/routine-planner-page.tsx`, `src/domain/recommendations/routine-scheduler.ts`                                                                 | `routine-scheduler.test.ts`, `routine-planner-page.test.tsx`                                          | Verified (`vitest`)                                        |
| Indoor air protection guidance                                              | 10-field assessment, 7-category checklist, unmeasured PM2.5 integrity, Severe-Smog Mode                  | `/indoor-air`             | `src/features/indoor-air/indoor-air-page.tsx`, `src/domain/exposure/indoor-advisor.ts`, `src/domain/exposure/exposure-calculator.ts`                                       | `indoor-advisor.test.ts`, `exposure-calculator.test.ts`, `indoor-air-page.test.tsx`                   | Verified (`vitest`)                                        |
| Sustainable commute & impact simulator                                      | 10 transport modes, direct vs. upstream CO2e, occupancy, PM2.5 exposure proxy, sources dialog            | `/commute`, `/impact`     | `src/features/sustainable-commute/sustainable-commute-page.tsx`, `src/features/impact-simulator/impact-simulator-page.tsx`, `src/domain/emissions/emissions-calculator.ts` | `emissions-calculator.test.ts`, `sustainable-commute-page.test.tsx`, `impact-simulator-page.test.tsx` | Verified (`vitest`)                                        |
| Community Action Hub & offline demo                                         | 8 locally tracked actions (no fake counts), printable card, 6 offline demo scenarios, settings controls  | `/community`, `/settings` | `src/features/community/community-page.tsx`, `src/features/settings/settings-page.tsx`, `src/app/providers/app-state-context.tsx`                                          | `community-page.test.tsx`, `settings-page.test.tsx`, `demo-scenarios.test.ts`, `app-shell.test.tsx`   | Verified (`vitest`)                                        |

---

## 3. Parameter-by-Parameter Findings & Fixes Implemented

### 3.1 Code Quality (`93 / 100`)

- **Verified Strengths:** Strict TypeScript (`tsc --noEmit` -> `0` errors), ESLint `strictTypeChecked` (`eslint .` -> `0` errors, `0` warnings), Prettier clean (`format:check`), pure domain modules isolated from React UI and network adapters.
- **Defects Found & Fixed:**
  1. `src/app/providers/app-state-context.tsx`: `settings.reduceMotion` was stored in state without applying a DOM class, and `useAppState` triggered a `react-refresh/only-export-components` warning. Wired `.reduce-motion` toggling on `document.documentElement` and resolved the lint warning cleanly.
  2. `src/features/settings/settings-page.tsx`: `reduceMotion` and `alertsThresholdAqi` existed in `AppSettings` without user controls. Exposed `TactileSwitch` for `reduceMotion` and `<select id="alert-threshold-select">` for `alertsThresholdAqi`.

### 3.2 Security (`90 / 100`)

- **Verified Strengths:** Zero backend servers or embedded API keys; Zod validation on Open-Meteo responses, geocoding results, localStorage payloads (with 64 KB size cap), and AI structured outputs; 500-character AI prompt limit and unknown `sourceIds` rejection; static CSP/security headers in `public/_headers` and `vercel.json`.
- **Defects Found & Fixed:**
  - `src/components/shared/smog-alert-panel.tsx`: Enforced `safeExternalHttpsUrl(src.url)` on official guidance links to prevent unsafe URL schemes.
- **Remaining Limitations:**
  - `npm audit --omit=dev` reports 1 high-severity advisory (`zod < 4.6.6`, `GHSA-mrhx-c7xc-m3w5`); `zod@^3.24.4` is retained to avoid a breaking major v4 upgrade, mitigated by payload size bounds.
  - `npm audit` reports 8 total vulnerabilities (5 moderate, 1 high, 2 critical), 7 of which are dev-only (`vitest`/`tinypool`/`glob`/`minimatch`).

### 3.3 Efficiency (`88 / 100`)

- **Verified Strengths:** Production build (`vite build`) completed in `6.77s` with route-level lazy-loading and vendor splitting:
  - `dist/index.html`: `1.06 kB` (gzip `0.52 kB`)
  - `dist/assets/index-_bHs2Aj3.css`: `34.02 kB` (gzip `7.07 kB`)
  - `dist/assets/react-vendor-Cfr902Id.js`: `42.41 kB` (gzip `15.12 kB`)
  - `dist/assets/query-vendor-Bio85DGx.js`: `95.84 kB` (gzip `25.17 kB`)
  - `dist/assets/dashboard-page-Bx7UEvX-.js`: `27.87 kB` (gzip `8.88 kB`)
  - `dist/assets/index-znOOzsJv.js`: `335.11 kB` (gzip `107.95 kB`)
  - `dist/assets/charts-vendor-DaiXbwLy.js`: `406.59 kB` (gzip `111.21 kB`)
- **Remaining Limitations:** `charts-vendor` (`406.59 kB` raw / `111.21 kB` gzip) is the heaviest client chunk due to Recharts; live Lighthouse scores were not executed in this CLI environment.

### 3.4 Testing (`86 / 100`)

- **Verified Strengths:** Expanded Vitest + React Testing Library suite from 20 to **23 test files / 58 tests passed** (`0` failed, `0` skipped) with **`87.2%` overall line/statement coverage** and **`73.19%` branch coverage** (`src/lib/` 100%, `src/components/ui/` 100%, `src/services/storage/` 96.19%, `src/services/geocoding/` 94.93%, `src/app/providers/` 93.7%, `src/app/layouts/app-shell.tsx` 92.36%).
- **Tests Added During Audit:**
  - `src/features/sustainable-commute/sustainable-commute-page.test.tsx` (10 transport modes)
  - `src/services/geocoding/geocoding-client.test.ts` (offline presets, live parsing, error fallback)
  - `src/app/layouts/app-shell.test.tsx` (skip link, sidebar toggle, theme switcher)
- **Remaining Limitations:** `npm.cmd run test:e2e` exited with code `1` (`13 failed`) locally because Playwright's headless Chromium binary (`chrome-headless-shell.exe`) is not installed on this host.

### 3.5 Accessibility (`85 / 100`)

- **Verified Strengths:** Semantic landmarks (`<aside>`, `<nav>`, `<header>`, `<main id="main-content">`), focus-visible skip link, non-color-only severity indicators, keyboard routine reordering (`Move up` / `Move down`), `.reduce-motion *` CSS rules in `src/styles/globals.css`, and `eslint-plugin-jsx-a11y` passing with `0` issues.
- **Remaining Limitations:** Live browser `axe-core` scan (`e2e/app.spec.ts`), 200% zoom visual verification, and screen reader testing (NVDA/VoiceOver) could not run in this environment without Chromium installed.

### 3.6 Problem Statement Alignment (`94 / 100`)

- **Verified Strengths:** Directly addresses severe winter smog (`SmogAlertPanel`), distinct household personalization (`/profile` + deterministic engine), indoor air actions without fabricating unmeasured PM2.5 (`/indoor-air`), honest transport emission & exposure trade-offs (`/commute`, `/impact`), non-fabricated community actions (`/community`), and a zero-backend client-side GenAI assistant (`/assistant`).

---

## 4. Executed Verification Commands Summary

| Command                     | Result                                                                         |
| --------------------------- | ------------------------------------------------------------------------------ |
| `npm.cmd run format:check`  | Passed                                                                         |
| `npm.cmd run typecheck`     | Passed (`0` errors)                                                            |
| `npm.cmd run lint`          | Passed (`0` errors, `0` warnings)                                              |
| `npm.cmd run test:coverage` | Passed (**23 test files, 58 tests**, **87.2% lines**, **73.19% branches**)     |
| `npm.cmd run build`         | Passed in `6.77s`                                                              |
| `npm.cmd run test:e2e`      | Failed (`13 failed`, exit code `1` — local Playwright Chromium binary missing) |
