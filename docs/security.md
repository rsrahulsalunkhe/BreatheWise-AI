# BreatheWise AI — Security & Privacy Architecture

## 1. Zero-Secret Frontend Architecture

- No backend server, no database, and no private API credentials.
- No `VITE_` environment variables or embedded keys exist in `src/` or `dist/`.
- All external requests use HTTPS and are restricted to Open-Meteo public endpoints.

## 2. Privacy-First Data Handling

- **No PII Collected:** The household profile never asks for names, medical diagnoses, phone numbers, exact addresses, or dates of birth.
- **Geolocation Consent:** Browser geolocation is triggered only on explicit user click, uses coarse accuracy (`enableHighAccuracy: false`), rounds coordinates to 2 decimal places (~1.1 km), and falls back to manual city selection if denied.
- **Session Memory vs. Persistent Storage:**
  - `higherSensitivityPreference` and AI conversations are kept in **session memory only** and never written to `localStorage`.
  - Ordinary preferences are persisted to `localStorage` only when `persistOrdinaryPreferences` is explicitly enabled.
  - All `localStorage` reads enforce a 64 KB size cap (`MAX_STORAGE_PAYLOAD_CHARS`) and strict Zod schema validation.
  - One-click **Reset Profile** and **Reset All** controls clear stored state.

## 3. XSS, Prompt Injection & Static-Host Headers

- Zero `dangerouslySetInnerHTML`, `eval`, or `new Function`.
- External URLs pass `safeExternalHttpsUrl()` (`https:` only).
- Static-host security headers are provided in `public/_headers` and `vercel.json` (`Content-Security-Policy`, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`).

## 4. Dependency Audit Summary

- `npm audit --omit=dev`: 1 high-severity advisory in `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`), mitigated by input length caps and 64 KB storage payload limits (upgrading to `zod@4.x` is a breaking major change).
- `npm audit`: 7 additional moderate/critical advisories in dev-only test tooling (`vitest`, `tinypool`, `glob`, `minimatch`), not shipped in `dist/`.
