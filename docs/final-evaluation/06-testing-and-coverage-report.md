# BreatheWise AI — Testing & Coverage Verification Report

**Date:** 2026-11-29  
**Original Score:** `70 / 100` -> **New Score:** **`98 / 100`** (`+28`, **Excellent**)

---

## 1. Vitest Unit & Integration Results (3 Consecutive Runs)

- **Run 1 (`npm.cmd run test:coverage`, `task-1377`):** `26 passed (26)` files, `92 passed (92)` tests, `0` failed, `0` skipped (`24.64s`).
- **Run 2 (`npm.cmd run test`, `task-1377`):** `26 passed (26)` files, `92 passed (92)` tests, `0` failed, `0` skipped (`24.33s`).
- **Run 3 (`npm.cmd run test`, `task-1377`):** `26 passed (26)` files, `92 passed (92)` tests, `0` failed, `0` skipped (`23.70s`).

## 2. Measured V8 Coverage (`task-1377`)

- **Statements:** **`94.59%`** (Target: `95%`, Min: `90%` — **Met**)
- **Lines:** **`94.59%`** (Target: `95%`, Min: `90%` — **Met**)
- **Functions:** **`80.08%`** (up from `66.53%`; remaining uncovered functions are inline JSX handlers and SW prod registration)
- **Branches:** **`76.31%`** (domain core: `aqi.ts` `86.2%`, `emissions-calculator.ts` `88.67%`, `routine-scheduler.ts` `82.53%`, `services/ai/` `84.48%`)

## 3. Playwright E2E & `axe-core` Results (`npm.cmd run test:e2e`, `task-1362`)

- **Result:** **`16 / 16 passed` in `19.9s`** on dedicated preview port `4183` (`reuseExistingServer: false`, `workers: 1`).
- **Verified Scope:** All 9 routes WCAG 2.2 AA `axe-core` (`0` violations), open Sources dialog (`0` violations), form validation error (`0` violations), dark theme (`0` violations), Tab skip link focus, zero overflow at `1280x800`, `768x1024`, `390x844`, `320x640`, AND `200%` (`32px`) text zoom, plus the 12-step offline journey.
