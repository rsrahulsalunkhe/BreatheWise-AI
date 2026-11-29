import { describe, expect, it } from 'vitest';
import {
  classifyAqi,
  computeInversionRisk,
  findLowestExposureWindow,
  getAqiMeta,
  getRecommendedActivityWindows,
} from './aqi';
import type { HourlyForecastPoint } from '@/types/air-quality';

describe('US AQI domain utilities', () => {
  it('enforces exact US AQI category boundaries', () => {
    expect(classifyAqi(0)).toBe('good');
    expect(classifyAqi(50)).toBe('good');
    expect(classifyAqi(51)).toBe('moderate');
    expect(classifyAqi(100)).toBe('moderate');
    expect(classifyAqi(101)).toBe('sensitive');
    expect(classifyAqi(150)).toBe('sensitive');
    expect(classifyAqi(151)).toBe('unhealthy');
    expect(classifyAqi(200)).toBe('unhealthy');
    expect(classifyAqi(201)).toBe('very_unhealthy');
    expect(classifyAqi(300)).toBe('very_unhealthy');
    expect(classifyAqi(301)).toBe('hazardous');
  });

  it('handles negative and extreme AQI inputs deterministically', () => {
    expect(classifyAqi(-10)).toBe('good');
    expect(classifyAqi(500)).toBe('hazardous');
    expect(getAqiMeta('hazardous').label).toBe('Hazardous');
  });

  it('computes thermal inversion risk from boundary layer, wind, and PM2.5', () => {
    expect(computeInversionRisk(4, 180, 150)).toBe('severe');
    expect(computeInversionRisk(7, 280, 80)).toBe('high');
    expect(computeInversionRisk(9, 450, 35)).toBe('moderate');
    expect(computeInversionRisk(18, 900, 20)).toBe('low');
  });

  it('returns null/empty gracefully for insufficient hourly points', () => {
    expect(findLowestExposureWindow([])).toBeNull();
    expect(getRecommendedActivityWindows([])).toEqual([]);
  });

  it('identifies the lowest-exposure 3-hour window and activity windows with uncertainty', () => {
    const hourly: HourlyForecastPoint[] = [
      {
        timestamp: '2026-11-27T08:00:00Z',
        aqi: 240,
        pm25: 180,
        pm10: 260,
        no2: 65,
        o3: 30,
        co: 1.2,
        so2: 15,
        temperatureC: 8,
        windSpeedKmh: 4,
        boundaryLayerM: 180,
      },
      {
        timestamp: '2026-11-27T09:00:00Z',
        aqi: 220,
        pm25: 165,
        pm10: 240,
        no2: 60,
        o3: 32,
        co: 1.1,
        so2: 14,
        temperatureC: 9,
        windSpeedKmh: 5,
        boundaryLayerM: 210,
      },
      {
        timestamp: '2026-11-27T13:00:00Z',
        aqi: 120,
        pm25: 75,
        pm10: 110,
        no2: 35,
        o3: 45,
        co: 0.8,
        so2: 10,
        temperatureC: 15,
        windSpeedKmh: 10,
        boundaryLayerM: 700,
      },
      {
        timestamp: '2026-11-27T14:00:00Z',
        aqi: 110,
        pm25: 68,
        pm10: 100,
        no2: 32,
        o3: 48,
        co: 0.7,
        so2: 9,
        temperatureC: 16,
        windSpeedKmh: 11,
        boundaryLayerM: 750,
      },
      {
        timestamp: '2026-11-27T15:00:00Z',
        aqi: 115,
        pm25: 70,
        pm10: 105,
        no2: 34,
        o3: 44,
        co: 0.8,
        so2: 9,
        temperatureC: 15,
        windSpeedKmh: 10,
        boundaryLayerM: 710,
      },
    ];

    const window = findLowestExposureWindow(hourly);
    expect(window).not.toBeNull();
    expect(window?.averageAqi).toBe(115);
    expect(window?.peakReductionPercent).toBe(52);

    const activityWindows = getRecommendedActivityWindows(hourly);
    expect(activityWindows.length).toBeGreaterThanOrEqual(2);
    expect(activityWindows[0]?.uncertainty).toBe('low');
  });
});
