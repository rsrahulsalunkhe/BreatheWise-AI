import { describe, expect, it } from 'vitest';
import { formatMinuteOfDay, intervalsOverlap, optimizeDailyRoutine } from './routine-scheduler';
import { DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import type { HourlyForecastPoint } from '@/types/air-quality';
import type { RoutineActivity } from '@/types/routine';

function makeHourlyDay(aqiByHour: (hour: number) => number): HourlyForecastPoint[] {
  const base = new Date('2026-11-27T00:00:00');
  const points: HourlyForecastPoint[] = [];
  for (let h = 0; h < 24; h += 1) {
    const dt = new Date(base.getTime() + h * 3600_000);
    const aqi = aqiByHour(h);
    points.push({
      timestamp: dt.toISOString(),
      aqi,
      pm25: Math.round(aqi * 0.65),
      pm10: Math.round(aqi * 0.9),
      no2: 35,
      o3: 30,
      co: 0.9,
      so2: 10,
      temperatureC: 12,
      windSpeedKmh: 6,
      boundaryLayerM: h >= 13 && h <= 16 ? 700 : 200,
    });
  }
  return points;
}

describe('Routine Scheduler Engine', () => {
  it('respects fixed schedules and shifts flexible activities to lower-AQI non-overlapping windows', () => {
    const hourly = makeHourlyDay((h) => (h >= 13 && h <= 16 ? 85 : 220));
    const activities: RoutineActivity[] = [
      {
        id: 'fixed-1',
        type: 'office_commute',
        name: 'Fixed Office',
        startMinute: 14 * 60, // 14:00 (occupies 14:00-15:00)
        durationMinutes: 60,
        environment: 'outdoor',
        flexibility: 'fixed',
        intensity: 'light',
        transportMode: 'car_petrol',
        applicableMember: 'adults',
      },
      {
        id: 'flex-1',
        type: 'morning_exercise',
        name: 'Flexible Walk',
        startMinute: 7 * 60, // 07:00 (220 AQI)
        durationMinutes: 45,
        environment: 'outdoor',
        flexibility: 'flexible',
        intensity: 'light',
        transportMode: 'walk',
        applicableMember: 'adults',
      },
    ];

    const plan = optimizeDailyRoutine(activities, hourly, DEFAULT_FAMILY_PROFILE, {
      aqi: 220,
      pollutants: { pm25: 140, pm10: 200, no2: 40, o3: 30, co: 1, so2: 10 },
    });

    const fixed = plan.items.find((i) => i.activityId === 'fixed-1');
    const flex = plan.items.find((i) => i.activityId === 'flex-1');

    expect(fixed?.suggestedStartMinute).toBe(14 * 60);
    expect(fixed?.wasTimeChanged).toBe(false);

    // Flexible activity moves to clean afternoon window WITHOUT overlapping 14:00-15:00
    expect(flex?.wasTimeChanged).toBe(true);
    expect(
      intervalsOverlap(flex?.suggestedStartMinute ?? 0, 45, fixed?.suggestedStartMinute ?? 0, 60)
    ).toBe(false);
  });

  it('handles midnight boundaries cleanly in interval overlap and time formatting', () => {
    expect(formatMinuteOfDay(1445)).toBe('00:05');
    expect(formatMinuteOfDay(-30)).toBe('23:30');
    expect(intervalsOverlap(23 * 60 + 30, 60, 0, 20)).toBe(true);
    expect(intervalsOverlap(23 * 60 + 30, 60, 1 * 60, 30)).toBe(false);
  });

  it('handles missing hourly forecasts conservatively with qualitative comparison', () => {
    const activities: RoutineActivity[] = [
      {
        id: 'act-miss',
        type: 'grocery_shopping',
        name: 'Grocery Run',
        startMinute: 10 * 60,
        durationMinutes: 30,
        environment: 'outdoor',
        flexibility: 'flexible',
        intensity: 'light',
        transportMode: 'walk',
        applicableMember: 'elderly',
      },
    ];

    const plan = optimizeDailyRoutine(activities, [], DEFAULT_FAMILY_PROFILE, {
      aqi: 180,
      pollutants: { pm25: 110, pm10: 150, no2: 35, o3: 30, co: 0.8, so2: 9 },
    });

    expect(plan.comparison.hasQuantitativeForecast).toBe(false);
    expect(plan.comparison.originalExposureProxyUg).toBeNull();
    expect(plan.items[0]?.suggestedEnvironment).toBe('indoor');
  });

  it('enforces strict precautions and indoor alternatives on fully hazardous days (AQI >= 301)', () => {
    const hazardousHourly = makeHourlyDay(() => 340);
    const activities: RoutineActivity[] = [
      {
        id: 'haz-flex',
        type: 'evening_exercise',
        name: 'Evening Run',
        startMinute: 18 * 60,
        durationMinutes: 40,
        environment: 'outdoor',
        flexibility: 'flexible',
        intensity: 'vigorous',
        transportMode: 'none',
        applicableMember: 'adults',
      },
    ];

    const plan = optimizeDailyRoutine(activities, hazardousHourly, DEFAULT_FAMILY_PROFILE, {
      aqi: 340,
      pollutants: { pm25: 250, pm10: 320, no2: 70, o3: 25, co: 1.8, so2: 20 },
    });

    const item = plan.items[0];
    expect(item?.precautionLevel).toBe('strict');
    expect(item?.suggestedEnvironment).toBe('indoor');
    expect(item?.unhealthyWarning).toMatch(/not safe/i);
  });
});
