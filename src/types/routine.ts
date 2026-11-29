import type { CommuteMode } from '@/types/family';

export type RoutineActivityType =
  | 'morning_exercise'
  | 'school_dropoff_pickup'
  | 'office_commute'
  | 'outdoor_work'
  | 'grocery_shopping'
  | 'household_cleaning'
  | 'cooking'
  | 'window_ventilation'
  | 'evening_exercise'
  | 'custom';

export type ActivityEnvironment = 'indoor' | 'outdoor';
export type ActivityFlexibility = 'fixed' | 'flexible';
export type ActivityIntensity = 'light' | 'moderate' | 'vigorous';
export type ApplicableHouseholdGroup = 'children_teens' | 'adults' | 'elderly' | 'household';

export interface RoutineActivity {
  id: string;
  type: RoutineActivityType;
  name: string;
  startMinute: number;
  durationMinutes: number;
  environment: ActivityEnvironment;
  flexibility: ActivityFlexibility;
  intensity: ActivityIntensity;
  transportMode: CommuteMode | 'none';
  applicableMember: ApplicableHouseholdGroup;
}

export type RecommendationDecision = 'pending' | 'accepted' | 'rejected';

export interface ScheduledActivityRecommendation {
  activityId: string;
  original: RoutineActivity;
  suggestedStartMinute: number;
  suggestedEnvironment: ActivityEnvironment;
  suggestedTransportMode: CommuteMode | 'none';
  originalHourAqi: number | null;
  suggestedHourAqi: number | null;
  wasTimeChanged: boolean;
  wasEnvironmentChanged: boolean;
  wasTransportChanged: boolean;
  priority: 'high' | 'medium' | 'low';
  precautionLevel: 'standard' | 'elevated' | 'strict';
  precautionNote: string;
  changeReason: string;
  unhealthyWarning: string | null;
  decision: RecommendationDecision;
}

export interface RoutineComparisonSummary {
  hasQuantitativeForecast: boolean;
  originalExposureProxyUg: number | null;
  optimizedExposureProxyUg: number | null;
  exposureProxyDeltaPercent: number | null;
  qualitativeSummary: string;
  disclaimer: string;
}

export interface OptimizedRoutinePlan {
  items: ScheduledActivityRecommendation[];
  comparison: RoutineComparisonSummary;
}
