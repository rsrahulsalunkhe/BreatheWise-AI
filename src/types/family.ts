export type SensitivityPreference = 'none' | 'moderate' | 'high';

export type CommuteMode =
  | 'car_petrol'
  | 'car_diesel'
  | 'car_ev'
  | 'motorcycle'
  | 'carpool'
  | 'bus_diesel'
  | 'metro_rail'
  | 'bicycle'
  | 'walk'
  | 'remote';

export type WindowSealingQuality = 'poor' | 'average' | 'tight';

export type CookingFuelType = 'electric_induction' | 'gas' | 'solid_fuel';

export type SchoolScheduleType = 'rigid_morning' | 'flexible' | 'none';

export type OfficeScheduleType = 'rigid_peak' | 'flexible_hours' | 'remote_only';

export type WorkFromHomeFlexibility = 'none' | 'hybrid_1_2_days' | 'full_remote';

export type OutdoorExercisePreference = 'none' | 'light_walk' | 'vigorous_run_cycle';

export type PreferredActivityTime = 'early_morning' | 'midday' | 'evening' | 'flexible';

export type BudgetPreference = 'constrained' | 'moderate' | 'flexible';

export interface HouseholdComposition {
  childrenAndTeens: number;
  adults: number;
  elderlyMembers: number;
}

export interface HouseholdSchedules {
  schoolSchedule: SchoolScheduleType;
  officeSchedule: OfficeScheduleType;
  workFromHomeFlexibility: WorkFromHomeFlexibility;
  preferredActivityTime: PreferredActivityTime;
}

export interface HomeEnvironment {
  hasHepaPurifier: boolean;
  purifierCount: number;
  windowSealing: WindowSealingQuality;
  cookingFuel: CookingFuelType;
  indoorPlantsCount: number;
  squareMeters: number;
}

export interface CommuteBaseline {
  primaryMode: CommuteMode;
  oneWayDistanceKm: number;
  daysPerWeek: number;
}

export interface FamilyProfile {
  householdSize: number;
  composition: HouseholdComposition;
  higherSensitivityPreference: SensitivityPreference;
  schedules: HouseholdSchedules;
  outdoorExercisePreference: OutdoorExercisePreference;
  budgetPreference: BudgetPreference;
  home: HomeEnvironment;
  commute: CommuteBaseline;
  persistOrdinaryPreferences: boolean;
}
