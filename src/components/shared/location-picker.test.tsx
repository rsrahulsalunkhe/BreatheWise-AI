import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import { LocationPicker } from './location-picker';

function renderPicker() {
  return render(
    <AppStateProvider>
      <LocationPicker
        activeCityName="Delhi"
        activeRegion="National Capital Territory"
        activeCountry="India"
        activeTimezone="Asia/Kolkata"
      />
    </AppStateProvider>
  );
}

describe('LocationPicker component', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('supports city preset selection, debounced search results, and geolocation consent/denial', async () => {
    const user = userEvent.setup({ delay: null });
    renderPicker();

    expect(screen.getByText(/Delhi, National Capital Territory, India/i)).toBeInTheDocument();

    // Quick preset button updates persisted settings
    await user.click(screen.getByRole('button', { name: 'Mumbai' }));
    const savedAfterPreset = window.localStorage.getItem(STORAGE_KEYS.APP_SETTINGS) ?? '';
    expect(savedAfterPreset).toContain('"selectedCityId":"mumbai"');

    // Debounced autocomplete search in offline-demo mode
    const searchInput = screen.getByLabelText(/Search city for air quality/i);
    await user.type(searchInput, 'Kanpur');
    const kanpurOption = await screen.findByRole('button', { name: /Kanpur/i });
    await user.click(kanpurOption);
    expect(searchInput).toHaveValue('');

    // Geolocation consent granted
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: vi.fn((success: PositionCallback) => {
          success({ coords: { latitude: 19.076, longitude: 72.877 } } as GeolocationPosition);
        }),
      },
      configurable: true,
    });
    await user.click(screen.getByRole('button', { name: /Use Approximate Location/i }));
    const savedGeo = window.localStorage.getItem(STORAGE_KEYS.APP_SETTINGS) ?? '';
    expect(savedGeo).toContain('Approximate Local Area');

    // Geolocation consent denied shows non-crashing recovery feedback
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: vi.fn((_s: PositionCallback, error?: PositionErrorCallback | null) => {
          error?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError);
        }),
      },
      configurable: true,
    });
    await user.click(screen.getByRole('button', { name: /Use Approximate Location/i }));
    expect(await screen.findByText(/permission was declined/i)).toBeInTheDocument();
  });
});
