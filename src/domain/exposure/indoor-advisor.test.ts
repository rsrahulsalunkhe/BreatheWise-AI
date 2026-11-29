import { describe, expect, it } from 'vitest';
import {
  calculateChecklistCompletion,
  generateIndoorRecommendations,
  getIndoorMeasurementStatus,
} from './indoor-advisor';
import { DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import { DEFAULT_INDOOR_ASSESSMENT } from '@/services/storage/local-storage';

describe('Indoor Air Protection Advisor', () => {
  it('displays "Indoor air quality not measured." when no indoor sensor reading is supplied', () => {
    const unmeasured = getIndoorMeasurementStatus(null);
    expect(unmeasured.measured).toBe(false);
    expect(unmeasured.displayValue).toBe('Indoor air quality not measured.');

    const measured = getIndoorMeasurementStatus(64);
    expect(measured.measured).toBe(true);
    expect(measured.displayValue).toBe('64 µg/m³ PM2.5');
    expect(measured.sourceLabel).toBe('User-entered data');
  });

  it('supports no-purifier households with constrained budgets without assuming purchases', () => {
    const recs = generateIndoorRecommendations(
      {
        ...DEFAULT_INDOOR_ASSESSMENT,
        hasAirPurifier: false,
        budget: 'constrained',
      },
      DEFAULT_FAMILY_PROFILE,
      { aqi: 220 }
    );

    expect(recs).toHaveLength(7);
    const filtration = recs.find((r) => r.category === 'filtration');
    expect(filtration?.costCategory).toBe('No Cost');
    expect(filtration?.whatToDo).toMatch(/zero-cost source control|community clean-air refuges/i);
  });

  it('handles unavailable outdoor forecasts conservatively and includes room safety warnings', () => {
    const recs = generateIndoorRecommendations(
      DEFAULT_INDOOR_ASSESSMENT,
      DEFAULT_FAMILY_PROFILE,
      null
    );

    const ventilation = recs.find((r) => r.category === 'ventilation');
    expect(ventilation?.whatToDo).toMatch(/unavailable/i);

    const cleanerRoom = recs.find((r) => r.category === 'cleaner_room');
    expect(cleanerRoom?.limitations.join(' ')).toMatch(/emergency exit|overheating|seal/i);
  });

  it('labels progress strictly as Checklist Completion', () => {
    const recs = generateIndoorRecommendations(DEFAULT_INDOOR_ASSESSMENT, DEFAULT_FAMILY_PROFILE, {
      aqi: 180,
    });
    const progress = calculateChecklistCompletion(recs, [recs[0]?.id ?? '', recs[1]?.id ?? '']);

    expect(progress.completedCount).toBe(2);
    expect(progress.totalCount).toBe(7);
    expect(progress.label).toMatch(/Checklist Completion$/);
  });
});
