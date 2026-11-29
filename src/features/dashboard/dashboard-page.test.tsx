import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppStateProvider } from '@/app/providers/app-state-context';
import DashboardPage from './dashboard-page';

function renderDashboard() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <AppStateProvider>
          <DashboardPage />
        </AppStateProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
}

describe('DashboardPage integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('surfaces unavailable state on API failure and lets the user switch to Demo Scenario', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    renderDashboard();

    expect(await screen.findByText(/Data Unavailable/i, {}, { timeout: 4000 })).toBeInTheDocument();

    const demoButton = screen.getByRole('button', { name: /Switch to Offline Demo Scenario/i });
    await user.click(demoButton);

    expect(await screen.findByText(/Demo Scenario \(Fictionalized\)/i)).toBeInTheDocument();
    expect(screen.getByText(/US AQI vs\. India CPCB AQI/i)).toBeInTheDocument();
    expect(screen.getByText(/Multi-Day US AQI Outlook/i)).toBeInTheDocument();
  });

  it('allows switching between bundled Indian cities in Demo mode', async () => {
    const user = userEvent.setup({ delay: null });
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

    renderDashboard();

    const mumbaiButton = await screen.findByRole('button', { name: 'Mumbai' }, { timeout: 10000 });
    await user.click(mumbaiButton);

    expect(await screen.findByText(/Mumbai, Maharashtra, India/i)).toBeInTheDocument();
  });

  it('activates Smog Alert Mode for Very Unhealthy / Hazardous conditions', async () => {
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

    renderDashboard();

    expect(
      await screen.findByText(/Smog Alert Mode:/i, {}, { timeout: 10000 })
    ).toBeInTheDocument();
    expect(screen.getByText(/Immediate Precaution Checklist/i)).toBeInTheDocument();
  });

  it('handles geolocation permission denial gracefully and keeps manual selection functional', async () => {
    const user = userEvent.setup({ delay: null });
    window.localStorage.setItem(
      'breathewise.app_settings.v1',
      JSON.stringify({
        dataMode: 'offline-demo',
        demoScenario: 'stale_forecast',
        selectedCityId: 'delhi',
        customLocation: null,
        temperatureUnit: 'C',
        theme: 'light',
        highContrastCharts: false,
        reduceMotion: false,
        alertsThresholdAqi: 150,
      })
    );

    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (
          _success: unknown,
          errorCb: (err: { code: number; PERMISSION_DENIED: number }) => void
        ) => {
          errorCb({ code: 1, PERMISSION_DENIED: 1 });
        },
      },
      configurable: true,
    });

    renderDashboard();

    expect(await screen.findByText(/Stale Data — Unverified/i)).toBeInTheDocument();

    const geoButton = screen.getByRole('button', { name: /Use Approximate Location/i });
    await user.click(geoButton);

    expect(await screen.findByText(/Location permission was declined/i)).toBeInTheDocument();
  });
});
