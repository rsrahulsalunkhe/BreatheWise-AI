# BreatheWise AI — Urban Air Quality Assistant

> **Google Prompt War Challenge 6:** Help families and communities navigate severe winter smog and urban air pollution with personalized low-emission daily routines, indoor air quality improvements, and sustainable alternatives while explaining the direct impact of each decision.

---

## Solution Overview

**BreatheWise AI** is a privacy-first, frontend-only React + TypeScript Single-Page Application (and lightweight PWA) designed around an environmental instrument aesthetic. It combines real-time keyless **Open-Meteo** air quality and geocoding telemetry with deterministic exposure/emissions engines, a dual-provider client-side AI assistant (**Browser-Native `LanguageModel` Prompt API** + deterministic **Rules-Based Guidance** fallback), and 6 offline demonstration scenarios so the entire experience works with zero backend servers, zero private API keys, and zero mandatory authentication.

---

## Feature Summary

| Route | Module | Key Capabilities |
|---|---|---|
| `/` | **Air Monitor Dashboard** | Skeuomorphic analog US AQI dial, 6-pollutant meter array, 24h forecast chart, 4-day outlook with uncertainty ratings, activity windows, AI daily briefing, Smog Alert Mode, and US AQI vs. CPCB AQI explanation |
| `/assistant` | **AI Assistant** | Dual-provider client-side AI (`BrowserNativeAIProvider` + `RulesBasedAssistantProvider`), 7 suggested questions, streaming preview, stop/retry/clear controls, and Zod-validated structured output |
| `/planner` | **Daily Routine Planner** | Pure non-overlapping scheduler respecting fixed commitments, midnight boundaries, and hazardous days; Morning/Afternoon/Evening timeline, hourly AQI strip, keyboard reordering, print, and anonymized share |
| `/indoor-air` | **Indoor Air Protection** | 10-field household assessment, 7-category checklist, strict indoor data integrity (`"Indoor air quality not measured."` when unmeasured), Severe-Smog Mode, and CO/egress safety warnings |
| `/commute` | **Sustainable Commute** | 10-mode comparator separating direct tailpipe from upstream/lifecycle CO2e |
| `/impact` | **Impact Simulator** | Interactive distance slider, vehicle occupancy, ambient PM2.5 exposure-time proxy (`µg·h/m³`), transparent calculation breakdown, Sources & Assumptions dialog, and saved scenarios |
| `/community` | **Community Action Hub** | 8 practical neighborhood actions with **locally tracked** save/complete status (zero fabricated counts), household/neighborhood action plan, printable awareness card, and copyable messages |
| `/profile` | **Family Profile & Privacy** | Anonymous household composition, schedules, transport, and budget; session-memory-only sensitivity preference and explicit consent toggle for ordinary preferences |
| `/settings` | **Settings & Data Mode** | Auto vs. Offline Demo mode, 6 deterministic demo scenarios, Open-Meteo city search, Dark/Light theme, High-Contrast charts, Reduce Motion, and Reset All |

---

## Technology Stack

- **Core:** React 19, TypeScript (strict mode), Vite 7
- **UI & Styling:** Tailwind CSS, Radix UI primitives, Lucide React, Recharts
- **State, Forms & Validation:** TanStack Query, React Router, React Hook Form, Zod
- **Testing & Quality:** Vitest, React Testing Library, Playwright, `@axe-core/playwright`, ESLint (`strictTypeChecked` + `jsx-a11y`), Prettier

---

## Architecture Overview

- `src/app/` — Application shell (`AppShell`), error-bounded providers (`AppStateProvider`, `QueryProvider`), and code-split `AppRouter`
- `src/components/` — Reusable skeuomorphic UI primitives (`TactileButton`, `TactileSwitch`, `InstrumentCard`, `AQIGauge`, `ForecastChart`, `PollutantMeter`, `SmogAlertPanel`, `LocationPicker`, `AssistantMessage`)
- `src/domain/` — Pure, framework-independent business logic (`aqi.ts`, `exposure-calculator.ts`, `indoor-advisor.ts`, `emissions-calculator.ts`, `recommendation-engine.ts`, `routine-scheduler.ts`)
- `src/services/` — Zod-validated external adapters (`open-meteo-client.ts`, `geocoding-client.ts`, `local-storage.ts`) and client-side AI providers (`ai-provider.ts`, `browser-native-provider.ts`, `rules-based-provider.ts`)
- `src/data/` — Versioned emission factors, curated authority knowledge base, bundled Indian/global city presets, and offline demo fixtures
- `src/features/` — Lazy-loaded route modules

See [docs/architecture.md](docs/architecture.md) for detailed module diagrams and state flows.

---

## Installation & Running Locally

```bash
npm ci
npm run dev
```

On Windows PowerShell where script execution policy restricts `npm.ps1`, use `npm.cmd` (e.g., `npm.cmd ci`, `npm.cmd run dev`).

### Verification & Testing Commands

```bash
npm run typecheck      # Strict TypeScript check
npm run lint           # ESLint (strictTypeChecked + jsx-a11y)
npm run format:check   # Prettier verification
npm run test           # Vitest unit & integration tests
npm run test:coverage  # Vitest with V8 coverage report
npm run build          # Production build to dist/
npm run test:e2e       # Playwright E2E + axe-core WCAG 2.2 AA suite
```

If running `test:e2e` locally for the first time, install Chromium first:

```bash
npx playwright install chromium
```

---

## Static Deployment

BreatheWise AI compiles to a static bundle in `dist/` with no backend server required.

- **Cloudflare Pages / Netlify:** Deploy `dist/`. Security headers are configured in [public/_headers](public/_headers).
- **Vercel:** Deploy `dist/` with [vercel.json](vercel.json) providing SPA fallback rewrites and security headers.

---

## GenAI Provider Setup & Browser Compatibility

- **Works Everywhere:** `RulesBasedAssistantProvider` runs deterministically in all modern browsers using verified telemetry, household rules, and curated authority sources.
- **Optional On-Device Generative AI (`BrowserNativeAIProvider`):** Supported in Chrome/Edge desktop builds with the `LanguageModel` Prompt API enabled:
  1. Enable `chrome://flags/#prompt-api-for-gemini-nano`
  2. Enable `chrome://flags/#optimization-guide-on-device-model` (`Enabled BypassPerfRequirement`)
  3. Restart the browser, open `/assistant`, and click **Enable On-Device AI** when prompted.

---

## Offline Demonstration Instructions

1. Open `/settings` and toggle **Force Offline Demo Mode** (or disconnect your network).
2. Switch between the 6 bundled scenarios: **Favorable**, **Moderate**, **Unhealthy**, **Severe Winter Smog**, **Stale Forecast**, and **API Unavailable**.
3. Bundled Indian & global city presets (**Delhi, Mumbai, Pune, Nashik, Lucknow, Kanpur, Bengaluru, Lahore, Salt Lake City**) work offline with zero network calls.

---

## Data Sources, Methodology, Security & Accessibility

- **Data Sources & Attribution:** [docs/data-sources.md](docs/data-sources.md)
- **AI System Architecture:** [docs/ai-system.md](docs/ai-system.md)
- **Security & Privacy Decisions:** [docs/security.md](docs/security.md)
- **Testing & Accessibility Report:** [docs/testing-report.md](docs/testing-report.md)
- **Independent Evaluation & Traceability Matrix:** [docs/evaluation-report.md](docs/evaluation-report.md)

---

## Known Limitations

- Open-Meteo provides regional atmospheric model estimates, not street-level or indoor sensor readings.
- Live browser Lighthouse and Playwright E2E runs were not executed in the local CLI environment due to missing Chromium headless binaries; CI in [.github/workflows/ci.yml](.github/workflows/ci.yml) is configured to run them on push/PR.
- `zod < 4.6.6` has a high-severity advisory (`GHSA-mrhx-c7xc-m3w5`) mitigated via input/storage payload size limits; upgrading to `zod@4.x` is a breaking major change.
