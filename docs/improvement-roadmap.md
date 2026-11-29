# BreatheWise AI — Prioritized Improvement Roadmap

**Date:** 2026-11-27  
**Current Overall Score:** **`564 / 600` (`94.00%`)** — **NEEDS IMPROVEMENT**  
**Internal Target:** `>= 570 / 600` (`>= 95.00%`), all parameters `>= 90 / 100`

---

## 1. Highest-Priority P1 Actions (Required for >= 95% Readiness)

1. **Resolve `zod < 4.6.6` High-Severity Production Advisory (`ISS-001`, Security)**
   - Evaluate upgrading `zod` (`package.json:40`) to `>=4.6.6` alongside `@hookform/resolvers` compatibility, re-running `npm run typecheck`, `npm run test`, and `npm run audit --omit=dev`.
2. **Execute Live Chrome `LanguageModel` Smoke Test (`ISS-002`, Problem Statement Alignment)**
   - Run `/assistant` on Chrome Desktop with `#prompt-api-for-gemini-nano` enabled and capture the browser version, model output, Zod validation pass, and fallback behavior (`docs/final-evaluation/08-genai-verification.md`).
3. **Run Standalone Lighthouse CLI Audit (`ISS-003`, Efficiency & Accessibility)**
   - Install/run `lighthouse` against `npm run preview` for Mobile and Desktop to verify formal Performance (`95+`), Accessibility (`100`), TBT (`<=200ms`), LCP, and CLS medians.
4. **Raise V8 Branch (`75.08%`) & Function (`66.53%`) Coverage (`ISS-004`, Testing & Code Quality)**
   - Add targeted tests for `src/components/shared/location-picker.tsx` (`65.73%`), `src/features/settings/settings-page.tsx` (`76.63%` — city search UI & temperature unit), `src/features/routine-planner/routine-planner-page.tsx`, and `src/hooks/use-service-worker.ts` (`39.02%`), and remove or export/use unused `src/components/charts/hourly-aqi-chart.tsx` (`0%`).

---

## 2. Secondary P2/P3 Improvements

- **P2 — Manual Screen Reader & 200% Text Zoom Audit (`ISS-005`, Accessibility):** Verify all 9 routes with NVDA/VoiceOver and 200% zoom in Chrome.
- **P2 — Split Large Page Modules & Deduplicate Zod Enums (`ISS-006`, `ISS-007`, Code Quality & Security):** Extract sub-components/schemas from `impact-simulator-page.tsx` (`600` lines) and `indoor-air-page.tsx` (`434` lines); share commute mode Zod enum from `src/services/storage/local-storage.ts`. Also evaluate whether `style-src 'unsafe-inline'` can be tightened without breaking Recharts/Radix.
- **P3 — Mobile Header AQI Badge Truncation (`ISS-008`, UI/UX):** Adjust narrow mobile `AqiBadge` formatting (`max-w-[115px] truncate` at `app-shell.tsx:226`) so `"Hazardous"` is not clipped to `"Hazardou"` on `390x844`.

---

## 3. Trajectory Note

Addressing `ISS-001` through `ISS-004` targets the remaining **`-6`-point** gap (`94.00%` -> `95.00%+`) across Security, Efficiency, Testing, and Problem Statement Alignment (future score changes depend on actual verified execution results).
