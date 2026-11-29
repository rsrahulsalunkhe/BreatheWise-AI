import { describe, expect, it } from 'vitest';
import {
  calculateModeEmissions,
  compareCommuteModes,
  evaluateCommuteImpact,
} from './emissions-calculator';
import { DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import type { HourlyForecastPoint } from '@/types/air-quality';

const SAMPLE_HOURLY: HourlyForecastPoint[] = [
  {
    timestamp: '2026-11-27T08:00:00',
    aqi: 220,
    pm25: 120,
    pm10: 180,
    no2: 50,
    o3: 30,
    co: 1.1,
    so2: 12,
    temperatureC: 11,
    windSpeedKmh: 5,
    boundaryLayerM: 200,
  },
];

describe('Emissions & Exposure Proxy Calculator', () => {
  it('handles zero distance and invalid negative inputs safely', () => {
    const zeroDist = calculateModeEmissions('car_petrol', 0, 2, 5, 1);
    expect(zeroDist.weeklyTotalKg).toBe(0);
    expect(zeroDist.monthlyTotalKg).toBe(0);

    const negativeInputs = calculateModeEmissions('car_petrol', -15, -2, -3, -4);
    expect(negativeInputs.weeklyTotalKg).toBe(0);
    expect(negativeInputs.occupancyApplied).toBe(1);
  });

  it('clamps vehicle occupancy to >= 1 and ignores occupancy for passenger-km modes', () => {
    const solo = calculateModeEmissions('car_petrol', 10, 2, 5, 0);
    expect(solo.occupancyApplied).toBe(1);

    const carpool3 = calculateModeEmissions('carpool', 10, 2, 5, 3);
    expect(carpool3.occupancyApplied).toBe(3);
    expect(carpool3.weeklyTotalKg).toBeCloseTo(solo.weeklyTotalKg / 3, 1);

    const busOcc1 = calculateModeEmissions('bus_diesel', 10, 2, 5, 1);
    const busOcc4 = calculateModeEmissions('bus_diesel', 10, 2, 5, 4);
    expect(busOcc4.weeklyTotalKg).toBe(busOcc1.weeklyTotalKg);
  });

  it('handles zero baseline (percentageDifference = null) and honest negative savings', () => {
    const result = evaluateCommuteImpact(
      {
        oneWayDistanceKm: 10,
        tripsPerDay: 2,
        workingDaysPerWeek: 5,
        currentMode: 'walk',
        alternativeMode: 'car_petrol',
        currentOccupancy: 1,
        alternativeOccupancy: 1,
        currentOutdoorMinutesPerTrip: 30,
        alternativeOutdoorMinutesPerTrip: 5,
        forecastWindow: 'morning_peak',
      },
      SAMPLE_HOURLY,
      220
    );

    expect(result.baseline.weeklyTotalKg).toBe(0);
    expect(result.percentageDifference).toBeNull();
    expect(result.weeklyDifferenceKg).toBeLessThan(0);
    expect(result.monthlyDifferenceKg).toBeCloseTo(result.weeklyDifferenceKg * 4.33, 1);
  });

  it('computes µg·h/m³ exposure proxy and handles unavailable hourly forecasts', () => {
    const withForecast = evaluateCommuteImpact(
      {
        oneWayDistanceKm: 10,
        tripsPerDay: 2,
        workingDaysPerWeek: 5,
        currentMode: 'car_petrol',
        alternativeMode: 'bicycle',
        currentOccupancy: 1,
        alternativeOccupancy: 1,
        currentOutdoorMinutesPerTrip: 12,
        alternativeOutdoorMinutesPerTrip: 30,
        forecastWindow: 'morning_peak',
      },
      SAMPLE_HOURLY,
      220
    );

    // 120 µg/m³ * (30/60 * 2 * 5 = 5 hours) = 600 µg·h/m³
    expect(withForecast.exposure.hasPm25Forecast).toBe(true);
    expect(withForecast.exposure.alternativeProxyUgHoursPerM3).toBe(600);
    expect(withForecast.hazardousActiveTravelWarning).toMatch(/Safety Priority/i);

    const withoutForecast = evaluateCommuteImpact(
      {
        oneWayDistanceKm: 10,
        tripsPerDay: 2,
        workingDaysPerWeek: 5,
        currentMode: 'car_petrol',
        alternativeMode: 'metro_rail',
        currentOccupancy: 1,
        alternativeOccupancy: 1,
        currentOutdoorMinutesPerTrip: 10,
        alternativeOutdoorMinutesPerTrip: 15,
        forecastWindow: 'morning_peak',
      },
      [],
      null
    );

    expect(withoutForecast.exposure.hasPm25Forecast).toBe(false);
    expect(withoutForecast.exposure.baselineProxyUgHoursPerM3).toBeNull();
  });

  it('compares all 10 commute modes against baseline', () => {
    const rows = compareCommuteModes(DEFAULT_FAMILY_PROFILE.commute, 210);
    expect(rows).toHaveLength(10);
    const ev = rows.find((r) => r.mode === 'car_ev');
    expect(ev?.weeklyDirectKg).toBe(0);
    expect(ev?.weeklyUpstreamKg).toBeGreaterThan(0);
  });
});
