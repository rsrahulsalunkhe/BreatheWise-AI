import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchLocations } from './geocoding-client';

describe('Open-Meteo Geocoding client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns bundled presets matching query in offline-demo mode', async () => {
    const results = await searchLocations('Mumbai', 'offline-demo');
    expect(results.some((r) => r.name === 'Mumbai' && r.country === 'India')).toBe(true);
  });

  it('parses remote Open-Meteo geocoding responses and falls back on error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 101,
              name: 'Jaipur',
              admin1: 'Rajasthan',
              country: 'India',
              timezone: 'Asia/Kolkata',
              latitude: 26.9124,
              longitude: 75.7873,
            },
          ],
        }),
        { status: 200 }
      )
    );

    const live = await searchLocations('Jaipur', 'auto');
    expect(live[0]?.name).toBe('Jaipur');
    expect(live[0]?.region).toBe('Rajasthan');

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network error'));
    const fallback = await searchLocations('Pune', 'auto');
    expect(fallback.some((r) => r.name === 'Pune')).toBe(true);
  });
});
