import { z } from 'zod';
import { DEFAULT_APP_SETTINGS, DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import {
  INITIAL_COMMUNITY_ACTIONS,
  type CommunityActionItem,
} from '@/data/fixtures/community-alerts';
import type { FamilyProfile } from '@/types/family';
import type { IndoorAssessment } from '@/types/indoor';
import type { AppSettings } from '@/types/settings';

export const CommuteModeSchema = z.enum([
  'car_petrol',
  'car_diesel',
  'car_ev',
  'motorcycle',
  'carpool',
  'bus_diesel',
  'metro_rail',
  'bicycle',
  'walk',
  'remote',
]);

export const FamilyProfileSchema = z.object({
  householdSize: z.number().int().min(1).max(20),
  composition: z.object({
    childrenAndTeens: z.number().int().min(0).max(15),
    adults: z.number().int().min(0).max(15),
    elderlyMembers: z.number().int().min(0).max(15),
  }),
  higherSensitivityPreference: z.enum(['none', 'moderate', 'high']),
  schedules: z.object({
    schoolSchedule: z.enum(['rigid_morning', 'flexible', 'none']),
    officeSchedule: z.enum(['rigid_peak', 'flexible_hours', 'remote_only']),
    workFromHomeFlexibility: z.enum(['none', 'hybrid_1_2_days', 'full_remote']),
    preferredActivityTime: z.enum(['early_morning', 'midday', 'evening', 'flexible']),
  }),
  outdoorExercisePreference: z.enum(['none', 'light_walk', 'vigorous_run_cycle']),
  budgetPreference: z.enum(['constrained', 'moderate', 'flexible']),
  home: z.object({
    hasHepaPurifier: z.boolean(),
    purifierCount: z.number().int().min(0).max(12),
    windowSealing: z.enum(['poor', 'average', 'tight']),
    cookingFuel: z.enum(['electric_induction', 'gas', 'solid_fuel']),
    indoorPlantsCount: z.number().int().min(0).max(50),
    squareMeters: z.number().min(15).max(1000),
  }),
  commute: z.object({
    primaryMode: CommuteModeSchema,
    oneWayDistanceKm: z.number().min(0).max(200),
    daysPerWeek: z.number().int().min(0).max(7),
  }),
  persistOrdinaryPreferences: z.boolean(),
}) satisfies z.ZodType<FamilyProfile, FamilyProfile>;

export const AppSettingsSchema: z.ZodType<AppSettings> = z.object({
  dataMode: z.enum(['auto', 'offline-demo']),
  demoScenario: z.enum([
    'favorable',
    'moderate',
    'unhealthy',
    'severe_winter_smog',
    'api_unavailable',
    'stale_forecast',
  ]),
  selectedCityId: z.string().min(1),
  customLocation: z
    .object({
      name: z.string().min(1).max(100),
      region: z.string().max(100),
      country: z.string().max(100),
      timezone: z.string().max(80),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    })
    .nullable(),
  temperatureUnit: z.enum(['C', 'F']),
  theme: z.enum(['light', 'dark']),
  highContrastCharts: z.boolean(),
  reduceMotion: z.boolean(),
  alertsThresholdAqi: z.number().int().min(50).max(400),
});

export const CommunityActionsSchema: z.ZodType<CommunityActionItem[]> = z.array(
  z.object({
    id: z.string().min(1),
    category: z.enum([
      'school_transport',
      'anti_idling',
      'errands',
      'public_transport',
      'open_burning',
      'verified_info',
      'household_practices',
      'smog_checklist',
    ]),
    title: z.string().min(1),
    description: z.string(),
    practicalSteps: z.string(),
    educationalMessage: z.string(),
    saved: z.boolean(),
    completed: z.boolean(),
  })
);

export const NeighborhoodPlanSchema = z.string().max(1000);

export const IndoorAssessmentSchema: z.ZodType<IndoorAssessment> = z.object({
  numberOfRooms: z.number().int().min(1).max(12),
  hasAirPurifier: z.boolean(),
  cookingMethod: z.enum(['electric_induction', 'gas', 'solid_fuel']),
  hasKitchenExhaust: z.boolean(),
  smokingExposure: z.enum(['none', 'occasional_balcony', 'indoor']),
  incenseOrCandleUsage: z.enum(['never', 'occasional', 'daily']),
  cleaningHabit: z.enum(['dry_sweep_broom', 'damp_mop', 'hepa_vacuum']),
  ventilationHabit: z.enum(['always_open', 'morning_evening', 'midday_only', 'kept_closed']),
  manualIndoorPm25: z.number().min(0).max(999).nullable(),
  budget: z.enum(['constrained', 'moderate', 'flexible']),
  severeSmogMode: z.boolean(),
  completedChecklistIds: z.array(z.string()),
});

export const DEFAULT_INDOOR_ASSESSMENT: IndoorAssessment = {
  numberOfRooms: 3,
  hasAirPurifier: false,
  cookingMethod: 'gas',
  hasKitchenExhaust: true,
  smokingExposure: 'none',
  incenseOrCandleUsage: 'occasional',
  cleaningHabit: 'dry_sweep_broom',
  ventilationHabit: 'morning_evening',
  manualIndoorPm25: null,
  budget: 'moderate',
  severeSmogMode: false,
  completedChecklistIds: [],
};

export const STORAGE_KEYS = {
  FAMILY_PROFILE: 'breathewise.family_profile.v1',
  APP_SETTINGS: 'breathewise.app_settings.v1',
  COMMUNITY: 'breathewise.community_actions.v1',
  NEIGHBORHOOD_PLAN: 'breathewise.neighborhood_plan.v1',
  INDOOR_ASSESSMENT: 'breathewise.indoor_assessment.v1',
} as const;

const MAX_STORAGE_PAYLOAD_CHARS = 65_536;

export function loadValidatedStorage<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw || raw.length > MAX_STORAGE_PAYLOAD_CHARS) return fallback;
    const parsedJson: unknown = JSON.parse(raw);
    const result = schema.safeParse(parsedJson);
    if (!result.success) {
      return fallback;
    }
    return result.data;
  } catch {
    return fallback;
  }
}

export function saveValidatedStorage<T>(key: string, schema: z.ZodType<T>, value: T): boolean {
  const result = schema.safeParse(value);
  if (!result.success) {
    return false;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(result.data));
    return true;
  } catch {
    return false;
  }
}

export function clearAllAppStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.FAMILY_PROFILE);
    window.localStorage.removeItem(STORAGE_KEYS.APP_SETTINGS);
    window.localStorage.removeItem(STORAGE_KEYS.COMMUNITY);
    window.localStorage.removeItem(STORAGE_KEYS.INDOOR_ASSESSMENT);
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export function loadInitialIndoorAssessment(): IndoorAssessment {
  return loadValidatedStorage(
    STORAGE_KEYS.INDOOR_ASSESSMENT,
    IndoorAssessmentSchema,
    DEFAULT_INDOOR_ASSESSMENT
  );
}

export function loadInitialProfile(): FamilyProfile {
  const stored = loadValidatedStorage(
    STORAGE_KEYS.FAMILY_PROFILE,
    FamilyProfileSchema,
    DEFAULT_FAMILY_PROFILE
  );
  // Sensitive preferences are always kept in session memory only by default
  return {
    ...stored,
    higherSensitivityPreference: DEFAULT_FAMILY_PROFILE.higherSensitivityPreference,
  };
}

export function saveProfileWithConsent(profile: FamilyProfile): void {
  if (!profile.persistOrdinaryPreferences) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.FAMILY_PROFILE);
    } catch {
      // Ignore storage errors
    }
    return;
  }
  // Never persist sensitive preference to localStorage
  const sanitizedForStorage: FamilyProfile = {
    ...profile,
    higherSensitivityPreference: 'none',
  };
  saveValidatedStorage(STORAGE_KEYS.FAMILY_PROFILE, FamilyProfileSchema, sanitizedForStorage);
}

export function loadInitialSettings(): AppSettings {
  return loadValidatedStorage(STORAGE_KEYS.APP_SETTINGS, AppSettingsSchema, DEFAULT_APP_SETTINGS);
}

export function loadInitialCommunityActions(): CommunityActionItem[] {
  return loadValidatedStorage(
    STORAGE_KEYS.COMMUNITY,
    CommunityActionsSchema,
    INITIAL_COMMUNITY_ACTIONS
  );
}

export function loadInitialNeighborhoodPlan(): string {
  return loadValidatedStorage(STORAGE_KEYS.NEIGHBORHOOD_PLAN, NeighborhoodPlanSchema, '');
}
