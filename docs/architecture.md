# BreatheWise AI — System Architecture

## 1. Architectural Principles

- **Frontend-Only SPA + Lightweight PWA:** Zero Node.js backend, zero database, zero authentication walls, and zero private API keys.
- **Strict Layer Separation:**
  1. **Domain Layer (`src/domain/`):** Pure TypeScript functions for US AQI classification, exposure proxies, indoor air protection rules, emissions math, and non-overlapping routine scheduling.
  2. **Services Layer (`src/services/`):** Zod-validated external adapters for Open-Meteo Air Quality/Weather, Open-Meteo Geocoding, `localStorage` persistence, and dual-provider AI orchestration.
  3. **Application State (`src/app/providers/`):** `AppStateProvider` manages household profile, settings, indoor assessment, routine activities, and community commitments; `QueryProvider` configures TanStack Query caching.
  4. **Presentation Layer (`src/features/`, `src/components/`):** Skeuomorphic environmental instrument components and 9 lazy-loaded feature routes.

---

## 2. Routing & Code Splitting

All 9 routes are lazy-loaded in `src/app/router/app-router.tsx` with `React.lazy` and `Suspense`:

- `/` → `DashboardPage` (also lazy-loads `ForecastChart` / Recharts separately)
- `/assistant` → `AssistantPage`
- `/planner` → `RoutinePlannerPage`
- `/indoor-air` → `IndoorAirPage`
- `/commute` → `SustainableCommutePage`
- `/impact` → `ImpactSimulatorPage`
- `/community` → `CommunityPage`
- `/profile` → `FamilyProfilePage`
- `/settings` → `SettingsPage`

Manual vendor chunks in `vite.config.ts`:

- `react-vendor`: `react`, `react-dom`, `react-router-dom`
- `query-vendor`: `@tanstack/react-query`, `zod`
- `charts-vendor`: `recharts`

---

## 3. Data & Offline Flow

1. `useAirQuality()` reads active city/coordinates and `dataMode` from `AppStateContext`.
2. In `auto` mode, `fetchAirQualitySnapshot()` queries Open-Meteo Air Quality + Weather APIs over HTTPS with an 8-second `AbortSignal` timeout and validates responses with Zod.
3. On failure, `AirQualityApiError` surfaces an explicit `Data Unavailable` view with one-click recovery into `Offline Demo Mode`—never disguising fallback fixtures as live observations.
4. `public/sw.js` caches static shell and hashed `/assets/*` bundles while excluding Open-Meteo API hosts so live readings are never cached indefinitely.
