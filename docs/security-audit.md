# BreatheWise AI — Security Audit Report

**Date:** 2026-11-27  
**Security Score:** **`93 / 100`** (Target: `95 / 100`, Gap: `-2`, Status: **Strong**)

---

## 1. Rubric Breakdown

| Criterion                         | Max | Score | Verified Evidence & Notes                                                                                                                                                                                                                                                                              |
| --------------------------------- | --: | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API key and credential protection |  20 |    20 | `Select-String` across `src/` and `dist/` (`*.ts`, `*.tsx`, `*.js`, `*.html`) returned **0 matches** (`AIza`, `sk-...`, `ghp_`, `Bearer`, `PRIVATE KEY`). Open-Meteo is keyless; zero private credentials in `.env` or bundle.                                                                         |
| Input and API response validation |  15 |    14 | Zod validates Open-Meteo AQI/weather/geocoding (`open-meteo-client.ts`, `geocoding-client.ts`) and persisted storage (`local-storage.ts`); `SavedScenarioSchema` in `impact-simulator-page.tsx:36-60` duplicates mode enums rather than sharing canonical bounds (-1).                                 |
| XSS and injection prevention      |  15 |    15 | Zero `dangerouslySetInnerHTML`, `eval`, or `new Function`; external URLs validated via `safeExternalHttpsUrl` (`src/lib/url-safety.ts`, enforced in `smog-alert-panel.tsx`).                                                                                                                           |
| AI output security                |  15 |    14 | 500-char prompt sanitization, untrusted input delimiters (`browser-native-provider.ts:80-81`), `APPROVED_SOURCE_IDS` allowlist, Zod schema output check, 25s abort timeout, and `session.destroy()`. Live Gemini Nano adversarial prompt fuzzing not executed (-1).                                    |
| Privacy and browser storage       |  10 |    10 | Anonymous household data only; `higherSensitivityPreference` kept in session memory; consent-gated ordinary preferences; 64 KB storage limit (`local-storage.ts`).                                                                                                                                     |
| Dependency vulnerabilities        |  10 |     6 | `npm.cmd audit --omit=dev` ran cleanly and reported **1 high** (`zod < 4.6.6`, `GHSA-mrhx-c7xc-m3w5` — breaking v4 upgrade, mitigated by payload caps); `npm.cmd audit` reported **8 total** (5 moderate, 1 high, 2 critical; 7 dev-only `vitest`/`tinypool`/`glob`/`minimatch`) (-4).                 |
| Network security                  |   5 |     5 | Strictly HTTPS Open-Meteo API endpoints + `upgrade-insecure-requests`.                                                                                                                                                                                                                                 |
| Security headers and CSP          |   5 |     4 | Configured in `public/_headers` and `vercel.json` (`frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`, HSTS); retains `style-src 'self' 'unsafe-inline'` for Recharts/Radix inline styles (-1). Note: Cloud Run deployment headers are unverified (static files only). |
| Permission management             |   5 |     5 | `Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=()` and explicit click-gated geolocation in `use-geolocation.ts`.                                                                                                                                                   |

---

## 2. Executed Security Checks

- **Credential Scan:** `Select-String` across `src/` and `dist/` -> **0 matches**.
- **`npm.cmd audit --omit=dev`:** 1 high (`zod < 4.6.6`, `GHSA-mrhx-c7xc-m3w5`).
- **`npm.cmd audit`:** 8 vulnerabilities (5 moderate, 1 high, 2 critical; 7 dev-only).
