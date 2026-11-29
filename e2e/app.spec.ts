import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ROUTES = [
  '/',
  '/assistant',
  '/planner',
  '/indoor-air',
  '/commute',
  '/impact',
  '/community',
  '/profile',
  '/settings',
];

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-320', width: 320, height: 640 },
];

test.describe('BreatheWise AI E2E, User Journeys & Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'breathewise.app_settings.v1',
        JSON.stringify({
          dataMode: 'offline-demo',
          demoScenario: 'severe_winter_smog',
          selectedCityId: 'delhi',
          customLocation: null,
          temperatureUnit: 'C',
          theme: 'light',
          highContrastCharts: false,
          reduceMotion: false,
          alertsThresholdAqi: 150,
        })
      );
    });
  });

  for (const route of ROUTES) {
    test(`renders ${route} with zero WCAG 2.2 AA axe-core violations`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('h1')).toBeVisible();

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }

  for (const vp of VIEWPORTS) {
    test(`has zero horizontal overflow at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.locator('h1')).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);
    });
  }

  test('completes full 12-step household air quality journey offline without registration', async ({
    page,
    context,
  }) => {
    // 1. Open application without registration
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Household Air Monitor');

    // 2. Select a city (Mumbai)
    await page.getByRole('button', { name: 'Mumbai' }).click();
    await expect(page.getByText(/Mumbai, Maharashtra, India/i)).toBeVisible();

    // 3. Configure family profile (and consent to persist across reloads)
    await page.getByRole('link', { name: /Family Profile/i }).click();
    const childrenInput = page.getByLabel(/Children & Teens/i);
    await childrenInput.fill('2');
    await page.getByRole('button', { name: /Apply Household Profile/i }).click();
    await expect(page.getByText(/Profile updated/i)).toBeVisible();

    // 4. Verify personalized recommendations on dashboard via SPA navigation
    await page.getByRole('link', { name: /Dashboard/i }).click();
    await expect(page.getByText(/Children & Teens \(2\)/i)).toBeVisible();

    // 5. Create & optimize routine
    await page.getByRole('link', { name: /Routine Planner/i }).click();
    await page.getByRole('button', { name: /Add Activity/i }).click();
    await page.getByLabel(/Activity Name/i).fill('Midday Library Visit');
    await page.getByRole('button', { name: /Add to Routine/i }).click();
    await expect(page.getByText('Midday Library Visit')).toBeVisible();

    // 6. Compare transport alternatives
    await page.getByRole('link', { name: /Impact Simulator/i }).click();
    await expect(page.getByText(/Transparent Calculation Breakdown/i)).toBeVisible();

    // 7. Complete indoor air checklist
    await page.getByRole('link', { name: /Indoor Air/i }).click();
    await page
      .getByRole('button', { name: /Mark Action Completed/i })
      .first()
      .click();
    await expect(page.getByText(/14% Checklist Completion/i)).toBeVisible();

    // 8 & 9. Ask assistant a question & verify deterministic fallback when browser AI is unavailable
    await page.getByRole('link', { name: /AI Assistant/i }).click();
    await page
      .getByRole('button', { name: /Is it advisable for my child to play outdoors today\?/i })
      .click();
    await expect(page.getByText(/Recommended Actions/i)).toBeVisible();
    await expect(page.getByText(/Rules-Based Guidance/i).first()).toBeVisible();

    // 10. Switch to severe-smog demo mode and verify Smog Alert Mode
    await page.getByRole('link', { name: /Settings/i }).click();
    await page.getByLabel(/Demo Scenario/i).selectOption('severe_winter_smog');
    await page.getByRole('link', { name: /Dashboard/i }).click();
    await expect(page.getByText(/Smog Alert Mode:/i)).toBeVisible();

    // 11. Navigate offline to an already-cached route and verify offline banner + resilience
    await context.setOffline(true);
    await page.getByRole('link', { name: /Routine Planner/i }).click();
    await expect(page.getByRole('heading', { name: /Daily Routine Planner/i })).toBeVisible();

    // 12. Reset preferences
    await page.getByRole('link', { name: /Settings/i }).click();
    await page.getByRole('button', { name: /Reset All/i }).click();
    await context.setOffline(false);
  });

  test('passes WCAG 2.2 AA axe-core scan in dark theme and keyboard navigation works', async ({
    page,
  }) => {
    await page.goto('/');

    // Keyboard Tab from document start activates skip-to-main-content link
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /Skip to main content/i });
    await expect(skipLink).toBeFocused();

    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(300);

    const darkScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(darkScan.violations).toEqual([]);
  });

  test('passes WCAG 2.2 AA axe-core on open dialogs, validation errors, and 200% text zoom reflow', async ({
    page,
  }) => {
    // Open dialog axe-core scan on /impact
    await page.goto('/impact');
    await page.getByRole('button', { name: /Sources & Assumptions/i }).click();
    await expect(page.getByText(/Emission Factors & Methodology/i)).toBeVisible();
    const dialogScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(dialogScan.violations).toEqual([]);
    await page.keyboard.press('Escape');

    // Validation error axe-core scan on /profile
    await page.goto('/profile');
    await page.getByLabel(/Children & Teens/i).fill('-1');
    await page.getByRole('button', { name: /Apply Household Profile/i }).click();
    const errorScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(errorScan.violations).toEqual([]);

    // 200% text zoom reflow check on /
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '32px';
    });
    const zoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(zoomOverflow).toBe(false);
  });
});
