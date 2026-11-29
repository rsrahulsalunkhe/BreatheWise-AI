# BreatheWise AI — Technical Audit Report

**Date:** 2026-11-27
**Scope:** Code Quality, Application Security, Static-Host Security Headers, Performance, and Verification

---

## 1. Code Quality Audit

### Verified Strengths

- **TypeScript Strict Mode (`tsconfig.json`):** `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, and `noImplicitReturns: true`.
- **Zero `any` Types & Zero Debug Logs:** Recursive scan of `src/` and `public/` confirmed zero occurrences of `: any`, `dangerouslySetInnerHTML`, `eval(`, `new Function`, `VITE_` secret exposure, or `console.log/warn/error`.
- **Separation of Concerns:** Pure domain engines (`src/domain/`) are decoupled from React presentation components (`src/features/`, `src/components/`) and external API/storage adapters (`src/services/`).

### Remaining Non-Blocking Lint Note

- `src/app/providers/app-state-context.tsx` emits 1 `react-refresh/only-export-components` warning in ESLint because `useAppState` is exported alongside `AppStateProvider` (does not affect production builds; `eslint .` exits with `0` errors).

---

## 2. Security Audit

### Findings & Mitigations Implemented

1. **External URL Protocol Validation (`src/lib/url-safety.ts`):**
   - Added `safeExternalHttpsUrl()` enforcing `parsed.protocol === 'https:'` before rendering external authority links in `src/components/shared/assistant-message.tsx`.
2. **Persisted Data & Payload Size Guards (`src/services/storage/local-storage.ts`):**
   - Added `MAX_STORAGE_PAYLOAD_CHARS = 65_536` check before `JSON.parse` and Zod schema validation to protect against oversized or corrupted `localStorage` payloads.
   - Sensitive household preferences (`higherSensitivityPreference`) and AI conversations are kept in session memory only and never written to `localStorage`.
3. **XSS & Prompt Injection Hardening:**
   - Zero `dangerouslySetInnerHTML` or dynamic code execution anywhere in the codebase.
   - `BREATHEWISE_SYSTEM_INSTRUCTION` explicitly treats user input and retrieved text as untrusted data; `validateStructuredModelOutput()` validates all AI responses with Zod and rejects unknown `sourceIds`.
4. **Approved HTTPS Endpoints Only:**
   - All network requests target HTTPS Open-Meteo endpoints (`air-quality-api.open-meteo.com`, `api.open-meteo.com`, `geocoding-api.open-meteo.com`) with `AbortSignal` timeouts and Zod validation.

### Dependency Vulnerability Audit (`npm audit`)

- **Production (`npm audit --omit=dev`):**
  - `zod < 4.6.6` (**High**, `GHSA-mrhx-c7xc-m3w5` — memory exhaustion on oversized constrained collections).
  - _Status:_ Unresolved major version upgrade (`zod@4.6.7` is a breaking major bump from `zod@^3.24.4`). Mitigated at the application boundary via `MAX_STORAGE_PAYLOAD_CHARS` (64 KB), `MAX_USER_QUESTION_LENGTH` (500 chars), and bounded API response parsing.
- **Development Dependencies (`npm audit`):**
  - 7 additional advisories in dev-only test tooling (`vitest`, `@vitest/mocker`, `tinypool`, `glob`, `minimatch`) requiring breaking major upgrades (`vitest@5.x`). Not included in the production client bundle (`dist/`).

### Static-Host Security Headers Configuration

Added ready-to-deploy static-host header configs in `public/_headers` (Cloudflare Pages / Netlify) and `vercel.json` (Vercel):

- `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://air-quality-api.open-meteo.com https://api.open-meteo.com https://geocoding-api.open-meteo.com; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: `geolocation=(self), camera=(), microphone=(), payment=(), usb=()`
- `X-Content-Type-Options`: `nosniff`
- `X-Frame-Options`: `DENY`
- `Strict-Transport-Security`: `max-age=31536000; includeSubDomains`

> **Note:** Header configurations are committed in repository files (`public/_headers`, `vercel.json`); live HTTP header enforcement depends on the target static host at deployment time and was not verified against a live remote host in this local environment.

---

## 3. Performance Audit & Measured Bundle Metrics

### Optimizations Implemented

- **Lazy-Loaded Chart Chunk (`src/features/dashboard/dashboard-page.tsx`):** Wrapped `ForecastChart` in `React.lazy` + `Suspense`, splitting `forecast-chart` (`1.44 kB` / `0.81 kB` gzip) so `charts-vendor` (`406.59 kB` / `111.21 kB` gzip) does not block initial dashboard KPI and analog gauge rendering.
- **Removed Expensive CSS Blur (`src/app/layouts/app-shell.tsx`, `src/features/impact-simulator/impact-simulator-page.tsx`):** Replaced `backdrop-blur-xs` on modal overlays with solid-alpha `bg-black/55` scrims for smoother mobile GPU compositing.
- **Route-Level Code Splitting (`src/app/router/app-router.tsx`):** All 9 feature routes are lazy-loaded.
- **Request Cancellation, Debouncing & Caching:** 300ms debounced city search with `AbortController`, TanStack Query caching (`staleTime: 10 min`, `refetchOnWindowFocus: false`), and on-demand-only Browser AI initialization.

### Measured Production Build (`vite build`)

- `dist/index.html`: `1.06 kB` (`0.51 kB` gzip)
- `dist/assets/index-*.css`: `33.59 kB` (`7.01 kB` gzip)
- `dist/assets/react-vendor-*.js`: `42.41 kB` (`15.12 kB` gzip)
- `dist/assets/query-vendor-*.js`: `95.84 kB` (`25.17 kB` gzip)
- `dist/assets/index-*.js`: `335.01 kB` (`107.93 kB` gzip)
- `dist/assets/dashboard-page-*.js`: `27.84 kB` (`8.87 kB` gzip)
- `dist/assets/charts-vendor-*.js` (lazy-loaded): `406.59 kB` (`111.21 kB` gzip)

### Environment & Measurement Limitations

- **Verified in this session:** `prettier --check`, `tsc --noEmit`, `eslint .` (0 errors, 1 warning), `vitest run` (15 test files, 39 tests passed), and `vite build` (`28.09s`).
- **Not measured in this session:** Live Lighthouse (Performance/Accessibility/LCP/CLS/INP) and Playwright E2E (`npm run test:e2e`) browser runs were not executed in this CLI environment; targets (Lighthouse 90+, Accessibility 95+, LCP <= 2.5s, CLS <= 0.1, INP <= 200ms) should be verified against `npm run preview` in a headless/desktop Chromium run.
