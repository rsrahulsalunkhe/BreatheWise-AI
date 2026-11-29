# BreatheWise AI — Project Requirements Document (PRD)

**Challenge:** Google Prompt War Challenge 6 — Urban Air Quality Assistant
**Architecture:** Frontend-only React + TypeScript SPA (Zero backend, zero private API keys, offline-first demo + keyless live Open-Meteo integration)

---

## 1. Problem Statement Alignment

| Challenge Requirement                                             | BreatheWise AI Feature                                                                                                                       | Route / Module                                                                  |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Help families & communities navigate severe winter smog           | Real-time AQI, PM2.5, NO2, thermal inversion risk, and 24-hour dispersion curve                                                              | `/` (`src/features/dashboard/`)                                                 |
| GenAI-powered assistant explaining direct impact of each decision | Context-aware AI Assistant combining household profile, local smog curve, and peer-reviewed IAQ knowledge base with impact cards & citations | `/assistant` (`src/features/assistant/`, `src/services/ai/assistant-engine.ts`) |
| Personalized low-emission daily routines                          | Time-blocked daily schedule aligned to morning inversion, afternoon dispersion window, evening cooking, and overnight clean-air sleep        | `/planner` (`src/features/routine-planner/`, `src/domain/recommendations/`)     |
| Indoor air quality improvements                                   | Indoor PM2.5 infiltration model, HEPA CADR sizing, induction vs gas NO2 impact, and interactive upgrade toggles                              | `/indoor-air` (`src/features/indoor-air/`, `src/domain/exposure/`)              |
| Sustainable commute alternatives                                  | 8-mode commute comparator (weekly CO2e, NOx, exhaust PM2.5, and smog suitability by AQI)                                                     | `/commute` (`src/features/sustainable-commute/`, `src/domain/emissions/`)       |
| Explain direct impact of decisions                                | Interactive multi-lever simulator quantifying indoor PM2.5 drop, % exposure reduction, and annual CO2e saved                                 | `/impact` (`src/features/impact-simulator/`)                                    |
| Community coordination                                            | Neighborhood anti-idling school zones, clean-air refuges, and collective CO2e pledges                                                        | `/community` (`src/features/community/`)                                        |
| Family vulnerability personalization                              | Household profile editor for children, older adults, asthma/COPD sensitivity, home sealing, and cooking fuel                                 | `/profile` (`src/features/family-profile/`)                                     |
| Connected + Offline demo modes                                    | Keyless Open-Meteo Air Quality & Geocoding APIs with automatic deterministic offline winter-smog fallback                                    | `/settings` (`src/features/settings/`, `src/services/air-quality/`)             |

---

## 2. Evaluation Parameter Mapping

### 2.1 Code Quality

- Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, zero `any`).
- Pure domain functions separated from React presentation components (`src/domain/` vs `src/features/`).
- Feature-based modular folder structure with `@/*` path aliases and ESLint (`strictTypeChecked`) + Prettier enforcement.

### 2.2 Security

- Zero backend, zero database, zero private API keys in frontend bundle.
- All external API responses (Open-Meteo Air Quality, Weather, Geocoding) and `localStorage` data are validated with `zod` schemas before use.
- `AppErrorBoundary` prevents unhandled rendering exceptions from exposing raw stack traces.

### 2.3 Efficiency

- Route-level code splitting via `React.lazy` and `Suspense` across all 9 routes.
- Vendor chunk splitting in `vite.config.ts` (`react-vendor`, `query-vendor`, `charts-vendor`).
- TanStack Query caching (`staleTime: 5 min`) minimizes redundant network calls.

### 2.4 Testing

- **Unit tests (Vitest):** Pure domain logic (`aqi.ts`, `exposure-calculator.ts`, `emissions-calculator.ts`).
- **Integration tests (React Testing Library):** Interactive Assistant page flow and state updates.
- **E2E & Accessibility tests (Playwright + axe-core):** Route navigation, interactive flows, and WCAG 2.1 AA automated audits.

### 2.5 Accessibility

- Semantic landmarks (`<aside>`, `<nav>`, `<main>`, `<header>`), skip-to-content link, `aria-live` status regions, and keyboard focus rings.
- Color is never used alone for AQI status (paired with text labels and numeric AQI).
- `prefers-reduced-motion` media query support and high-contrast chart toggle in `/settings`.

---

## 3. Demonstrating Genuine Client-Side Generative AI

BreatheWise AI uses a dual-provider `AIProvider` architecture (`src/services/ai/`) with **zero backend servers and zero exposed API keys**:

1. **`BrowserNativeAIProvider` (`src/services/ai/browser-native-provider.ts`):**
   - Uses the browser's built-in `LanguageModel` Prompt API (Gemini Nano on-device) when supported.
   - **How to test on supported hardware (Chrome / Edge Desktop):**
     1. Open `chrome://flags/#prompt-api-for-gemini-nano` and set it to **Enabled**.
     2. Open `chrome://flags/#optimization-guide-on-device-model` and set it to **Enabled BypassPerfRequirement**.
     3. Restart Chrome, navigate to `/assistant`, and click **Enable On-Device AI** if the model is downloadable.
     4. Observe streaming on-device generation, Zod schema validation, and `session.destroy()` resource cleanup.
2. **`RulesBasedAssistantProvider` (`src/services/ai/rules-based-provider.ts`):**
   - Automatically active on browsers without `LanguageModel` support, or whenever model output fails strict Zod validation (e.g., unknown source IDs or malformed JSON).
   - Clearly labeled **Rules-Based Guidance (Deterministic)** — never disguised as an LLM.
