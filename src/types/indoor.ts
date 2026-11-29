import type { BudgetPreference, CookingFuelType } from '@/types/family';

export type SmokingExposure = 'none' | 'occasional_balcony' | 'indoor';
export type IncenseCandleUsage = 'never' | 'occasional' | 'daily';
export type CleaningHabit = 'dry_sweep_broom' | 'damp_mop' | 'hepa_vacuum';
export type VentilationHabit = 'always_open' | 'morning_evening' | 'midday_only' | 'kept_closed';

export interface IndoorAssessment {
  numberOfRooms: number;
  hasAirPurifier: boolean;
  cookingMethod: CookingFuelType;
  hasKitchenExhaust: boolean;
  smokingExposure: SmokingExposure;
  incenseOrCandleUsage: IncenseCandleUsage;
  cleaningHabit: CleaningHabit;
  ventilationHabit: VentilationHabit;
  manualIndoorPm25: number | null;
  budget: BudgetPreference;
  severeSmogMode: boolean;
  completedChecklistIds: string[];
}

export type IndoorRecommendationCategory =
  'no_cost' | 'low_cost' | 'filtration' | 'cooking' | 'cleaning' | 'ventilation' | 'cleaner_room';

export interface IndoorRecommendation {
  id: string;
  category: IndoorRecommendationCategory;
  categoryLabel: string;
  whatToDo: string;
  whyItHelps: string;
  costCategory: 'No Cost' | 'Low Cost' | 'Equipment Upgrade';
  relevantMembers: string[];
  limitations: string[];
  evidenceSourceId: string;
  severePriority: number;
}
