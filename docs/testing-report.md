# BreatheWise AI — Testing & Accessibility Report

**Date:** 2026-11-27
**Test Runners:** Vitest + React Testing Library (`v8` coverage), Playwright + `@axe-core/playwright`
**CI Workflow:** [ci.yml](file:///c:/Rahul/BreatheWise%20AI/.github/workflows/ci.yml)

---

## 1. Automated Unit & Integration Test Results (Executed)

Command: `npm run test:coverage` (`npm.cmd run test:coverage` on Windows PowerShell)
Result: **23 test files passed, 58 tests passed** (`0` failed, `0` skipped).

### Test Suites Covered

- **Domain Logic (`src/domain/`):**
  - `aqi.test.ts` (5 tests): Exact US AQI category boundaries (`0, 50, 51, 100, 101, 150, 151, 200, 201, 300, 301`), negative/extreme AQI handling, thermal inversion risk, lowest-exposure 3-hour window, and activity window uncertainty.
  - `exposure-calculator.test.ts` (2 tests): Indoor PM2.5 infiltration + HEPA reduction and household group exposure.
  - `indoor-advisor.test.ts` (4 tests): Unmeasured vs. user-entered indoor readings, no-purifier constrained budgets, unavailable outdoor forecasts, room safety warnings, and `Checklist Completion` labeling.
  - `emissions-calculator.test.ts` (5 tests): Zero distance, invalid negative inputs, vehicle occupancy clamping vs. passenger-km modes, zero baseline (`percentageDifference: null`), honest negative savings, monthly/hour unit conversions, unavailable forecasts, and hazardous active travel warnings.
  - `recommendation-engine.test.ts` (4 tests): Distinct recommendations for a young adult, a household with children on a constrained budget, and an elderly high-sensitivity household under identical AQI; outdoor exercise not recommended solely for lowest-AQI hour; conservative stale-data handling; consent-gated storage.
  - `routine-scheduler.test.ts` (4 tests): Fixed vs. flexible schedules, overlap prevention, midnight boundaries, missing forecasts, and fully hazardous days (`AQI >= 301`).
- **Services & Utilities (`src/services/`, `src/lib/`):**
  - `open-meteo-client.test.ts` (4 tests): Valid Open-Meteo parsing, missing (`null`) pollutants recorded without fabrication, malformed schema rejection, and HTTP 429 rate-limit error handling.
  - `geocoding-client.test.ts`: Offline preset city lookup, live Open-Meteo geocoding parsing, and error fallback handling.
  - `demo-scenarios.test.ts` (1 test): All 6 demo scenarios (`favorable`, `moderate`, `unhealthy`, `severe_winter_smog`, `stale_forecast`, `api_unavailable`).
  - `ai-providers.test.ts` (4 tests): Unknown `sourceIds` rejection, 500-char input limit, urgent symptom emergency guidance, `BrowserNativeAIProvider` session lifecycle (`destroy()`), and deterministic fallback on invalid model output.
  - `local-storage.test.ts` (3 tests): Corrupted JSON rejection, > 64 KB payload guard, Zod validation, and consent/session-memory isolation.
  - `utils.test.ts` (4 tests): Temperature conversion, timestamp formatting, clamping, and HTTPS-only URL validation.
- **UI Integration (`src/app/`, `src/features/`, `src/components/`):**
  - `app-shell.test.tsx`: Skip-to-content link, sidebar collapse/expand toggle, and theme switcher.
  - `state-views.test.tsx` (2 tests), `dashboard-page.test.tsx` (4 tests — API failure, city switching, Smog Alert Mode, geolocation permission denial + stale data), `assistant-page.test.tsx` (2 tests — suggested chips, clearing, `Stop Generating` cancellation), `routine-planner-page.test.tsx` (1 test), `indoor-air-page.test.tsx` (1 test), `sustainable-commute-page.test.tsx` (10 transport modes), `impact-simulator-page.test.tsx` (1 test), `community-page.test.tsx` (1 test), `family-profile-page.test.tsx` (1 test), `settings-page.test.tsx` (1 test).

---

## 2. Measured Code Coverage (`@vitest/coverage-v8`)

Overall `src/` coverage: **87.2% Statements / Lines**, **73.19% Branches**, **61.2% Functions**.

| Module                                   | Lines      | Branches   | Notes                           |
| ---------------------------------------- | ---------- | ---------- | ------------------------------- |
| `src/lib/` (`utils.ts`, `url-safety.ts`) | **100%**   | **100%**   | Full coverage                   |
| `src/components/ui/`                     | **100%**   | **95.45%** | All primitives covered          |
| `src/components/charts/`                 | **99.33%** | —          | Forecast & chart rendering      |
| `src/app/layouts/app-shell.tsx`          | **92.36%** | **86.36%** | Skip link, nav, theme toggle    |
| `src/app/providers/`                     | **93.7%**  | **92.59%** | App state, theme, reduce-motion |
| `src/components/feedback/`               | **93.52%** | **76.47%** | State views & error states      |
| `src/components/shared/`                 | **89.8%**  | **72.82%** | Alert panels & location picker  |
| `src/services/ai/`                       | **83.01%** | **66.26%** | `ai-provider.ts` at **99.23%**  |
| `src/services/air-quality/`              | **91.7%**  | —          | Open-Meteo parsing & error path |
| `src/services/geocoding/`                | **94.93%** | —          | Presets & live geocoding search |
| `src/services/storage/`                  | **96.19%** | **79.16%** | Persistence & size guards       |

---

## 3. End-to-End & Automated Accessibility Status (`e2e/app.spec.ts`)

- **Suite Implemented:**
  - `axe-core` WCAG 2.2 AA (`wcag2a`, `wcag2aa`, `wcag22aa`) scans across all 9 routes (`/`, `/assistant`, `/planner`, `/indoor-air`, `/commute`, `/impact`, `/community`, `/profile`, `/settings`).
  - Viewport overflow assertions at Desktop (`1280x800`), Tablet (`768x1024`), and Mobile (`320x640`).
  - Full 12-step offline user journey (city selection, profile configuration, routine creation, impact comparison, indoor checklist, assistant query & fallback, severe-smog mode, offline navigation, and preference reset).
- **Local Execution Result:** **Not completed locally** (`npm run test:e2e` exited with code `1` because Playwright's headless Chromium binary is not downloaded on this machine: `chrome-headless-shell.exe` missing).
- **CI Execution:** Configured in `.github/workflows/ci.yml` to install Chromium (`npx playwright install --with-deps chromium`) and run `npm run test:e2e` on every push and pull request.

---

## 4. Manual Accessibility Verification & Limitations

Automated `axe-core` scans catch structural and contrast issues, but cannot prove full WCAG 2.2 AA compliance on their own. The following items are verified in code and require ongoing manual screen-reader/keyboard verification in a live browser:

- **Semantic Landmarks & Skip Link:** `<aside>`, `<nav>`, `<header>`, `<main id="main-content">`, and a focus-visible skip-to-content link are implemented in `src/app/layouts/app-shell.tsx`.
- **Color Independence:** AQI severity is always paired with numeric US AQI and text category labels (`Good`, `Moderate`, `Unhealthy`, etc.) across `AQIGauge`, `AqiBadge`, and the hourly strip.
- **Keyboard Operability:** Drag-and-drop is avoided in favor of explicit `Move up` / `Move down` tactile buttons; Radix Dialogs manage focus trapping and `Escape` dismissal.
- **Reduced Motion & Zoom:** `prefers-reduced-motion` is respected in `src/styles/globals.css`, and `16px` root typography with responsive grids supports 200% zoom and 320px narrow viewports.
- **Remaining Limitations:** Screen reader announcements (NVDA / VoiceOver), 200% browser zoom visual inspection, and live Chromium E2E execution should be performed on a machine with Playwright Chromium installed.
