import { describe, expect, it } from 'vitest';
import { estimateIndoorPm25, calculateHouseholdExposure } from './exposure-calculator';
import { DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import { getOfflineAirQualityFixture } from '@/data/fixtures/air-quality-fixtures';

describe('Exposure calculator', () => {
  it('reduces estimated indoor PM2.5 when HEPA purifiers and electric cooking are used', () => {
    const withoutHepa = estimateIndoorPm25(180, {
      hasHepaPurifier: false,
      purifierCount: 0,
      windowSealing: 'average',
      cookingFuel: 'gas',
      indoorPlantsCount: 0,
      squareMeters: 90,
    });

    const withHepaAndInduction = estimateIndoorPm25(180, {
      hasHepaPurifier: true,
      purifierCount: 2,
      windowSealing: 'tight',
      cookingFuel: 'electric_induction',
      indoorPlantsCount: 4,
      squareMeters: 90,
    });

    expect(withHepaAndInduction).toBeLessThan(withoutHepa);
    expect(withHepaAndInduction).toBeLessThan(35);
  });

  it('calculates household exposure and identifies high-risk members', () => {
    const snapshot = getOfflineAirQualityFixture({
      cityId: 'delhi',
      locationName: 'Delhi',
      region: 'National Capital Territory',
      country: 'India',
      timezone: 'Asia/Kolkata',
      latitude: 28.61,
      longitude: 77.2,
    });
    const summary = calculateHouseholdExposure(snapshot, DEFAULT_FAMILY_PROFILE);

    expect(summary.groupResults.length).toBeGreaterThanOrEqual(2);
    expect(summary.indoorPm25).toBeLessThan(summary.outdoorPm25);
    expect(summary.highestRiskGroup).not.toBeNull();
  });
});
