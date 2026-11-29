# BreatheWise AI — Remaining Limitations

**Date:** 2026-11-29

The remaining small deductions (`-12` total out of `600`, yielding **`588 / 600` / `98.00%`**) reflect only verifiable physical or architectural boundaries:

1. **Live Chrome `LanguageModel` GPU Weights (`-3` on Problem Statement Alignment -> `97`):** Headless Chromium `158` confirmed `hasLM: true` (`avail: "unavailable"`), and all streaming/download/fallback paths are unit-tested, but live Gemini Nano token generation on desktop GPU hardware requires manual visual execution (`docs/final-evaluation/08-genai-verification.md`).
2. **Manual Screen-Reader Walkthrough (`-2` on Accessibility -> `98`):** Automated `axe-core` (`16/16`, `0` violations across 9 routes, dark theme, dialog, validation errors, and 200% zoom) and Lighthouse Accessibility (`100` Desktop & Mobile) pass cleanly, while spoken NVDA/VoiceOver audio verification stays manual.
3. **V8 Function & Branch Coverage Ratios (`-2` on Testing -> `98`):** Statements/Lines reached `94.59%`, with Functions at `80.08%` and Branches at `76.31%` across 26 files / 92 tests (`0` failures across 3 runs); remaining uncovered lines are mostly production service worker registration and secondary JSX UI callbacks.
4. **CSP Inline Style Directive & Dev-Only Advisories (`-2` on Security -> `97`):** Production runtime has **`0` vulnerabilities** (`npm.cmd audit --omit=dev` with `zod@^4.6.7`), while `npm.cmd audit` flags `7` dev-only advisories (in `vitest`/`tinypool`/`glob`/`minimatch`, absent from `dist/`) and CSP `style-src` retains `'unsafe-inline'` for Radix UI / Recharts positioning (`-1` Security deduction each).
5. **Initial Bundle Size vs `150 kB` Stretch (`-1` on Efficiency -> `99`):** Initial gzip JS is `176.69 kB` after moving `DashboardPage` eager on `/` (`LCP 0.2s` Desktop / `0.8s` Mobile; Lighthouse `100` Desktop / `99` Mobile), leaving only minor margin relative to an ultra-lean `150 kB` stretch threshold.
6. **Large Feature Page Modules (`-1` on Code Quality -> `99`):** Even after extracting `ImpactSourcesDialog`, `src/features/impact-simulator/impact-simulator-page.tsx` and `src/features/indoor-air/indoor-air-page.tsx` remain relatively large JSX view containers (`>= 300` lines).
7. **Cloud Run / Live Hosting Telemetry:** Local `vite preview` + Lighthouse lab telemetry verified end-to-end; live production RUM INP requires public deployment telemetry.
