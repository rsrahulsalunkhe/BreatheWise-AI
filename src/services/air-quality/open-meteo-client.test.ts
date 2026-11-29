import { afterEach, describe, expect, it, vi } from 'vitest';
import { type AirQualityApiError, fetchAirQualitySnapshot } from './open-meteo-client';

const BASE_PARAMS = {
  cityId: 'pune',
  locationName: 'Pune',
  region: 'Maharashtra',
  country: 'India',
  timezone: 'Asia/Kolkata',
  latitude: 18.5204,
  longitude: 73.8567,
  dataMode: 'auto' as const,
};

describe('Open-Meteo Air Quality adapter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns explicitly labeled demo-scenario fixture in offline-demo mode', async () => {
    const result = await fetchAirQualitySnapshot({
      ...BASE_PARAMS,
      dataMode: 'offline-demo',
    });

    expect(result.source).toBe('offline-fixture');
    expect(result.dataModeState).toBe('demo-scenario');
    expect(result.locationName).toBe('Pune');
    expect(result.multiDay.length).toBe(4);
  });

  it('parses valid Open-Meteo responses and records missing pollutants without fabricating them', async () => {
    const aqPayload = {
      timezone: 'Asia/Kolkata',
      current: {
        time: '2026-11-27T09:00',
        us_aqi: 142,
        pm2_5: 52.4,
        pm10: 89.2,
        carbon_monoxide: null,
        nitrogen_dioxide: 36.1,
        sulphur_dioxide: null,
        ozone: 41.0,
      },
      hourly: {
        time: ['2026-11-27T09:00', '2026-11-27T10:00'],
        us_aqi: [142, 130],
        pm2_5: [52, 46],
        pm10: [89, 80],
        carbon_monoxide: [700, 650],
        nitrogen_dioxide: [36, 32],
        sulphur_dioxide: [10, 9],
        ozone: [41, 44],
      },
    };

    const weatherPayload = {
      hourly: {
        time: ['2026-11-27T09:00', '2026-11-27T10:00'],
        temperature_2m: [21.5, 23.0],
        wind_speed_10m: [7.2, 8.5],
        boundary_layer_height: [340, 480],
      },
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('air-quality-api.open-meteo.com')) {
        return Promise.resolve(new Response(JSON.stringify(aqPayload), { status: 200 }));
      }
      return Promise.resolve(new Response(JSON.stringify(weatherPayload), { status: 200 }));
    });

    const snapshot = await fetchAirQualitySnapshot(BASE_PARAMS);
    expect(snapshot.source).toBe('live-open-meteo');
    expect(snapshot.dataModeState).toBe('live-model');
    expect(snapshot.aqi).toBe(142);
    expect(snapshot.category).toBe('sensitive');
    expect(snapshot.pollutants.co).toBeNull();
    expect(snapshot.pollutants.so2).toBeNull();
    expect(snapshot.missingPollutants).toEqual(['co', 'so2']);
  });

  it('throws AirQualityApiError("malformed") on schema mismatch', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ unexpected: true }), { status: 200 })
    );

    await expect(fetchAirQualitySnapshot(BASE_PARAMS)).rejects.toMatchObject({
      name: 'AirQualityApiError',
      code: 'malformed',
    } satisfies Partial<AirQualityApiError>);
  });

  it('throws AirQualityApiError("rate_limit") on HTTP 429', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Too Many Requests', { status: 429 })
    );

    await expect(fetchAirQualitySnapshot(BASE_PARAMS)).rejects.toMatchObject({
      name: 'AirQualityApiError',
      code: 'rate_limit',
    } satisfies Partial<AirQualityApiError>);
  });
});
