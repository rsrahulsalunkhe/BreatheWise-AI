import { describe, expect, it } from 'vitest';
import { fetchAirQualitySnapshot } from './open-meteo-client';

const BASE = {
  cityId: 'delhi',
  locationName: 'Delhi',
  region: 'National Capital Territory',
  country: 'India',
  timezone: 'Asia/Kolkata',
  latitude: 28.6139,
  longitude: 77.209,
  dataMode: 'offline-demo' as const,
};

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

describe('Offline Demo Scenarios', () => {
  it('supports favorable, moderate, unhealthy, severe_winter_smog, stale_forecast, and api_unavailable scenarios', async () => {
    const fixedNow = new Date('2026-01-15T17:10:00.000Z');

    const favorable = await fetchAirQualitySnapshot({
      ...BASE,
      demoScenario: 'favorable',
      referenceNow: fixedNow,
    });
    expect(favorable.category).toBe('good');
    expect(favorable.aqi).toBeLessThanOrEqual(50);

    const moderate = await fetchAirQualitySnapshot({
      ...BASE,
      demoScenario: 'moderate',
      referenceNow: fixedNow,
    });
    expect(moderate.category).toBe('moderate');
    expect(moderate.aqi).toBeGreaterThanOrEqual(51);
    expect(moderate.aqi).toBeLessThanOrEqual(100);

    const unhealthy = await fetchAirQualitySnapshot({
      ...BASE,
      demoScenario: 'unhealthy',
      referenceNow: fixedNow,
    });
    expect(unhealthy.category).toBe('unhealthy');
    expect(unhealthy.aqi).toBeGreaterThanOrEqual(151);
    expect(unhealthy.aqi).toBeLessThanOrEqual(200);

    const severe = await fetchAirQualitySnapshot({
      ...BASE,
      demoScenario: 'severe_winter_smog',
      referenceNow: fixedNow,
    });
    expect(severe.aqi).toBeGreaterThanOrEqual(201);

    const stale = await fetchAirQualitySnapshot({
      ...BASE,
      demoScenario: 'stale_forecast',
      referenceNow: fixedNow,
    });
    const ageMs = fixedNow.getTime() - new Date(stale.updatedAt).getTime();
    expect(ageMs).toBeGreaterThan(3 * 3600_000);

    await expect(
      fetchAirQualitySnapshot({ ...BASE, demoScenario: 'api_unavailable', referenceNow: fixedNow })
    ).rejects.toMatchObject({ name: 'AirQualityApiError' });
  });

  it.each(HOURS)(
    'maintains advertised US AQI categories at hour %i:00 across all named scenarios',
    async (hour) => {
      const referenceNow = new Date(Date.UTC(2026, 0, 15, hour, 30, 0));

      const favorable = await fetchAirQualitySnapshot({
        ...BASE,
        timezone: 'UTC',
        demoScenario: 'favorable',
        referenceNow,
      });
      const moderate = await fetchAirQualitySnapshot({
        ...BASE,
        timezone: 'UTC',
        demoScenario: 'moderate',
        referenceNow,
      });
      const unhealthy = await fetchAirQualitySnapshot({
        ...BASE,
        timezone: 'UTC',
        demoScenario: 'unhealthy',
        referenceNow,
      });
      const severe = await fetchAirQualitySnapshot({
        ...BASE,
        timezone: 'UTC',
        demoScenario: 'severe_winter_smog',
        referenceNow,
      });

      expect(favorable.category).toBe('good');
      expect(moderate.category).toBe('moderate');
      expect(unhealthy.category).toBe('unhealthy');
      expect(severe.aqi).toBeGreaterThanOrEqual(201);
    }
  );

  it('is reproducible for identical timestamps and handles midnight and timezone boundaries', async () => {
    const midnightUtc = new Date('2026-01-15T23:45:00.000Z');
    const first = await fetchAirQualitySnapshot({
      ...BASE,
      timezone: 'America/Denver',
      demoScenario: 'unhealthy',
      referenceNow: midnightUtc,
    });
    const second = await fetchAirQualitySnapshot({
      ...BASE,
      timezone: 'America/Denver',
      demoScenario: 'unhealthy',
      referenceNow: midnightUtc,
    });

    expect(first).toEqual(second);
    expect(first.hourly).toHaveLength(24);
    expect(first.multiDay).toHaveLength(4);
  });
});
