import type { FamilyProfile } from '@/types/family';
import type { AppSettings } from '@/types/settings';

export const DEFAULT_FAMILY_PROFILE: FamilyProfile = {
  householdSize: 4,
  composition: {
    childrenAndTeens: 1,
    adults: 2,
    elderlyMembers: 1,
  },
  higherSensitivityPreference: 'moderate',
  schedules: {
    schoolSchedule: 'rigid_morning',
    officeSchedule: 'rigid_peak',
    workFromHomeFlexibility: 'hybrid_1_2_days',
    preferredActivityTime: 'early_morning',
  },
  outdoorExercisePreference: 'light_walk',
  budgetPreference: 'moderate',
  home: {
    hasHepaPurifier: true,
    purifierCount: 1,
    windowSealing: 'average',
    cookingFuel: 'gas',
    indoorPlantsCount: 4,
    squareMeters: 95,
  },
  commute: {
    primaryMode: 'car_petrol',
    oneWayDistanceKm: 12,
    daysPerWeek: 5,
  },
  persistOrdinaryPreferences: false,
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  dataMode: 'auto',
  demoScenario: 'severe_winter_smog',
  selectedCityId: 'delhi',
  customLocation: null,
  temperatureUnit: 'C',
  theme: 'light',
  highContrastCharts: false,
  reduceMotion: false,
  alertsThresholdAqi: 150,
};
