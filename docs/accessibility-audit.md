# BreatheWise AI — Accessibility Audit Report

**Date:** 2026-11-27  
**Accessibility Score:** **`95 / 100`** (Target: `95 / 100`, Gap: `0`, Status: **Excellent**)

---

## 1. Rubric Breakdown

| Criterion                            | Max | Score | Verified Evidence & Notes                                                                                                                                                                                                                                                                                     |
| ------------------------------------ | --: | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic HTML                        |  10 |    10 | `<aside aria-label="Primary navigation">`, `<nav>`, `<header>`, `<main id="main-content">` (`src/app/layouts/app-shell.tsx`), single `<h1>` per route.                                                                                                                                                        |
| Keyboard navigation                  |  15 |    14 | Tab activates skip link (verified in Playwright), keyboard `Move up` / `Move down` routine buttons (no drag-and-drop lock-in), Radix Dialogs; full manual keyboard walkthrough of open dialogs/dropdowns not separately recorded (-1).                                                                        |
| Color contrast                       |  15 |    15 | Automated `axe-core` (`wcag2a`, `wcag2aa`, `wcag22aa`) reported **0 color-contrast violations** across all 9 routes in light theme AND `/` in dark theme; high-contrast chart palette also available.                                                                                                         |
| Screen reader compatibility          |  15 |    11 | `AQIGauge` (`aqi-gauge.tsx:33-34`) and `ForecastChart` (`forecast-chart.tsx:33-34`) use `role="img"` + `aria-label` while SVG geometry has `aria-hidden="true"`, `/assistant` has `aria-live` status announcements, and semantic ARIA passes `axe-core`; **live NVDA / VoiceOver testing not executed** (-4). |
| Accessible forms                     |  10 |    10 | Explicit `<Label>` / `htmlFor` bindings and Zod + React Hook Form validation error messaging (`family-profile-page.tsx`).                                                                                                                                                                                     |
| Focus management                     |  10 |    10 | Focus-visible rings, Radix focus trapping/Escape dismissal, and `eslint-plugin-jsx-a11y` passing with **0 errors, 0 warnings**.                                                                                                                                                                               |
| Accessible charts and visualizations |  10 |    10 | Numeric US AQI + `AqiBadge` category text + hourly trend summaries accompany `AQIGauge` and `ForecastChart` (never color-only).                                                                                                                                                                               |
| Responsive reflow                    |  10 |    10 | Playwright verified **0 unintended horizontal overflow** across `1280x800`, `768x1024`, `390x844`, and `320x640`; visual screenshots reviewed.                                                                                                                                                                |
| Reduced-motion support               |   5 |     5 | Both `@media (prefers-reduced-motion: reduce)` (`src/styles/globals.css`) and user-toggled `.reduce-motion` root class (`src/app/providers/app-state-context.tsx`, `src/features/settings/settings-page.tsx:172-178`).                                                                                        |

---

## 2. Automated Verification & Remaining Manual Gaps

- **`npm.cmd run test:e2e` (`@axe-core/playwright`):** **15/15 passed**, **0 violations** (`wcag2a`, `wcag2aa`, `wcag22aa`) across all 9 routes + dark mode.
- **UI Polish Note:** On `390x844` mobile header (`mobile-dashboard.png`), the AQI pill displays `"314 AQI · Hazardou"` (final `"s"` truncated by `max-w-[115px] truncate` in `app-shell.tsx:226`); numeric AQI and full `"Hazardous"` inside the page card remain readable.
- **Unverified Manual Scope:** Live screen-reader walkthrough (NVDA / VoiceOver), 200% browser text-zoom verification, and standalone Lighthouse Accessibility `100` CLI execution remain pending.
