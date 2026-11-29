import { describe, expect, it } from 'vitest';
import {
  buildPersonalizedRecommendations,
  generateDailyRoutinePlan,
  generatePrioritizedActions,
} from './recommendation-engine';
import { getOfflineAirQualityFixture } from '@/data/fixtures/air-quality-fixtures';
import { DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import { saveProfileWithConsent, STORAGE_KEYS } from '@/services/storage/local-storage';
import type { FamilyProfile } from '@/types/family';

const SNAPSHOT = getOfflineAirQualityFixture({
  cityId: 'delhi',
  locationName: 'Delhi',
  region: 'National Capital Territory',
  country: 'India',
  timezone: 'Asia/Kolkata',
  latitude: 28.6139,
  longitude: 77.209,
});

const YOUNG_ADULT_PROFILE: FamilyProfile = {
  ...DEFAULT_FAMILY_PROFILE,
  householdSize: 1,
  composition: { childrenAndTeens: 0, adults: 1, elderlyMembers: 0 },
  higherSensitivityPreference: 'none',
  schedules: {
    schoolSchedule: 'none',
    officeSchedule: 'flexible_hours',
    workFromHomeFlexibility: 'hybrid_1_2_days',
    preferredActivityTime: 'early_morning',
  },
  outdoorExercisePreference: 'vigorous_run_cycle',
  budgetPreference: 'moderate',
  home: {
    ...DEFAULT_FAMILY_PROFILE.home,
    hasHepaPurifier: false,
    purifierCount: 0,
    cookingFuel: 'electric_induction',
  },
  commute: { primaryMode: 'bicycle', oneWayDistanceKm: 8, daysPerWeek: 5 },
};

const CHILDREN_CONSTRAINED_PROFILE: FamilyProfile = {
  ...DEFAULT_FAMILY_PROFILE,
  householdSize: 4,
  composition: { childrenAndTeens: 2, adults: 2, elderlyMembers: 0 },
  higherSensitivityPreference: 'moderate',
  schedules: {
    schoolSchedule: 'rigid_morning',
    officeSchedule: 'rigid_peak',
    workFromHomeFlexibility: 'none',
    preferredActivityTime: 'early_morning',
  },
  outdoorExercisePreference: 'light_walk',
  budgetPreference: 'constrained',
  home: {
    ...DEFAULT_FAMILY_PROFILE.home,
    hasHepaPurifier: false,
    purifierCount: 0,
    cookingFuel: 'gas',
  },
  commute: { primaryMode: 'bus_diesel', oneWayDistanceKm: 10, daysPerWeek: 5 },
};

const ELDERLY_HIGH_SENSITIVITY_PROFILE: FamilyProfile = {
  ...DEFAULT_FAMILY_PROFILE,
  householdSize: 3,
  composition: { childrenAndTeens: 0, adults: 1, elderlyMembers: 2 },
  higherSensitivityPreference: 'high',
  schedules: {
    schoolSchedule: 'none',
    officeSchedule: 'remote_only',
    workFromHomeFlexibility: 'full_remote',
    preferredActivityTime: 'midday',
  },
  outdoorExercisePreference: 'light_walk',
  budgetPreference: 'flexible',
  home: {
    ...DEFAULT_FAMILY_PROFILE.home,
    hasHepaPurifier: true,
    purifierCount: 1,
    cookingFuel: 'gas',
  },
  commute: { primaryMode: 'remote', oneWayDistanceKm: 0, daysPerWeek: 0 },
};

describe('Personalized Recommendation Engine', () => {
  it('produces meaningfully different recommendations for young adult, children, and elderly households under identical AQI', () => {
    const youngAdultRecs = buildPersonalizedRecommendations({
      snapshot: SNAPSHOT,
      hourly: SNAPSHOT.hourly,
      profile: YOUNG_ADULT_PROFILE,
    });
    const childrenRecs = buildPersonalizedRecommendations({
      snapshot: SNAPSHOT,
      hourly: SNAPSHOT.hourly,
      profile: CHILDREN_CONSTRAINED_PROFILE,
    });
    const elderlyRecs = buildPersonalizedRecommendations({
      snapshot: SNAPSHOT,
      hourly: SNAPSHOT.hourly,
      profile: ELDERLY_HIGH_SENSITIVITY_PROFILE,
    });

    // Young adult cycling at severe AQI: safety overrides zero-emission cycling; no school card
    expect(youngAdultRecs.some((r) => r.domain === 'school_commute')).toBe(false);
    const adultCommute = youngAdultRecs.find((r) => r.domain === 'office_commute');
    expect(adultCommute?.priority).toBe(1);
    expect(adultCommute?.title).toMatch(/Safety/i);

    // Children household: gets rigid-schedule school commute & zero-cost indoor filtration (no purifier purchase assumed)
    const schoolRec = childrenRecs.find((r) => r.domain === 'school_commute');
    expect(schoolRec).toBeDefined();
    expect(schoolRec?.applicableMembers).toContain('Children & Teens');
    expect(schoolRec?.suggestedTimeWindow).toMatch(/Fixed Bell Schedule/i);

    const budgetFiltration = childrenRecs.find((r) => r.domain === 'indoor_filtration');
    expect(budgetFiltration?.title).toMatch(/Zero-Cost/i);
    expect(budgetFiltration?.action).not.toMatch(/Buy|Purchase/i);

    // Elderly household: no school/office commute cards, errands tailored to older adults, P2 HEPA focus
    expect(elderlyRecs.some((r) => r.domain === 'school_commute')).toBe(false);
    expect(elderlyRecs.some((r) => r.domain === 'office_commute')).toBe(false);
    const elderlyErrands = elderlyRecs.find((r) => r.domain === 'shopping_errands');
    expect(elderlyErrands?.title).toMatch(/Older Adults/i);
    expect(elderlyErrands?.applicableMembers).toContain('Elderly Members');
  });

  it('does not recommend outdoor exercise merely because an hour has the lowest AQI of the day', () => {
    const recs = buildPersonalizedRecommendations({
      snapshot: SNAPSHOT,
      hourly: SNAPSHOT.hourly,
      profile: YOUNG_ADULT_PROFILE,
    });

    const exercise = recs.find((r) => r.domain === 'outdoor_exercise');
    expect(exercise).toBeDefined();
    expect(exercise?.title).toMatch(/Move Exercise Indoors/i);
    expect(exercise?.action).toMatch(/relatively better/i);
  });

  it('treats stale data conservatively and documents limitations', () => {
    const recs = buildPersonalizedRecommendations({
      snapshot: SNAPSHOT,
      hourly: SNAPSHOT.hourly,
      profile: YOUNG_ADULT_PROFILE,
      isStaleData: true,
    });

    const exercise = recs.find((r) => r.domain === 'outdoor_exercise');
    expect(exercise?.limitations.some((l) => l.toLowerCase().includes('stale'))).toBe(true);
  });

  it('keeps higherSensitivityPreference out of localStorage and respects persistOrdinaryPreferences consent', () => {
    window.localStorage.clear();
    saveProfileWithConsent({
      ...CHILDREN_CONSTRAINED_PROFILE,
      persistOrdinaryPreferences: false,
    });
    expect(window.localStorage.getItem(STORAGE_KEYS.FAMILY_PROFILE)).toBeNull();

    saveProfileWithConsent({
      ...CHILDREN_CONSTRAINED_PROFILE,
      higherSensitivityPreference: 'high',
      persistOrdinaryPreferences: true,
    });
    const raw = window.localStorage.getItem(STORAGE_KEYS.FAMILY_PROFILE);
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('"higherSensitivityPreference":"high"');
  });

  it('produces distinct guidance across Scenarios A, B, C, and D plus routine plans and prioritized actions', () => {
    const scenarioA: FamilyProfile = CHILDREN_CONSTRAINED_PROFILE; // Children, school travel, no purifier
    const scenarioB: FamilyProfile = ELDERLY_HIGH_SENSITIVITY_PROFILE; // Elderly, high sensitivity
    const scenarioC: FamilyProfile = {
      ...DEFAULT_FAMILY_PROFILE,
      householdSize: 2,
      composition: { childrenAndTeens: 0, adults: 2, elderlyMembers: 0 },
      higherSensitivityPreference: 'none',
      schedules: {
        schoolSchedule: 'none',
        officeSchedule: 'rigid_peak',
        workFromHomeFlexibility: 'none',
        preferredActivityTime: 'early_morning',
      },
      commute: { primaryMode: 'car_petrol', oneWayDistanceKm: 18, daysPerWeek: 5 },
    };
    const scenarioD: FamilyProfile = {
      ...DEFAULT_FAMILY_PROFILE,
      householdSize: 3,
      composition: { childrenAndTeens: 1, adults: 2, elderlyMembers: 0 },
      budgetPreference: 'constrained',
      home: { ...DEFAULT_FAMILY_PROFILE.home, hasHepaPurifier: false, purifierCount: 0 },
      commute: { primaryMode: 'bus_diesel', oneWayDistanceKm: 12, daysPerWeek: 6 },
    };

    const planA = generateDailyRoutinePlan(SNAPSHOT, scenarioA);
    const planB = generateDailyRoutinePlan(SNAPSHOT, scenarioB);
    const actionsC = generatePrioritizedActions(SNAPSHOT, scenarioC, false);
    const actionsD = generatePrioritizedActions(SNAPSHOT, scenarioD, true);

    const recsD = buildPersonalizedRecommendations({
      snapshot: SNAPSHOT,
      hourly: SNAPSHOT.hourly,
      profile: scenarioD,
      isStaleData: true,
    });

    expect(planA).toHaveLength(4);
    expect(planA[0]?.title).toMatch(/School & Work/i);
    expect(planB[3]?.recommendation).toMatch(/HEPA purifier/i);
    expect(actionsC.length).toBeGreaterThan(0);
    expect(actionsD.length).toBeGreaterThan(0);
    expect(recsD.some((r) => r.limitations.some((l) => l.toLowerCase().includes('stale')))).toBe(
      true
    );
  });
});
