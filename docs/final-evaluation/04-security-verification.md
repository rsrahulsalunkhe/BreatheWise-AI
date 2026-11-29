# BreatheWise AI — Security Verification Report

**Date:** 2026-11-29  
**Original Score:** `92 / 100` -> **New Score:** **`97 / 100`** (`+5`, **Excellent**)

---

## 1. Credential & Asset Scan

- Scanned `src/` and `dist/` (`*.ts`, `*.tsx`, `*.js`, `*.html`) for `AIza`, `sk-...`, `ghp_`, `Bearer ...`, and `PRIVATE KEY` -> **0 matches**.
- Zero backend servers, zero private API keys, and zero `VITE_*` secret environment variables.

## 2. Dependency Vulnerability Audit (`npm.cmd audit`)

- **`npm.cmd audit --omit=dev` (Production):** **`found 0 vulnerabilities`** after upgrading `zod` to **`^4.6.7`** (resolving `GHSA-mrhx-c7xc-m3w5`) and typing `FamilyProfileSchema` with `satisfies z.ZodType<FamilyProfile, FamilyProfile>` in `src/services/storage/local-storage.ts`.
- **`npm.cmd audit` (Full):** **7 dev-only vulnerabilities** (5 moderate, 2 critical in `vitest` / `@vitest/mocker` / `tinypool` / `glob` / `minimatch`, not shipped in `dist/`).
- **CI Integration:** `npm audit --omit=dev` enforced in `.github/workflows/ci.yml`.

## 3. Input Validation, AI Safety & Headers

- Shared `CommuteModeSchema` from `src/services/storage/local-storage.ts` reused in `src/features/impact-simulator/impact-simulator-page.tsx`.
- Zod validates Open-Meteo responses, geocoding results, persisted `localStorage` (`<= 64 KB`), and AI structured outputs (`APPROVED_SOURCE_IDS` allowlist, 500-char prompt cap, untrusted input delimiters, 25s abort timeout, `session.destroy()` cleanup).
- `public/_headers` and `vercel.json` enforce `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: geolocation=(self)`, and HSTS (`style-src 'unsafe-inline'` retained only for Radix/Recharts inline styles).
