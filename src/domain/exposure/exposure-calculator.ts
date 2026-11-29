import type { AirQualitySnapshot } from '@/types/air-quality';
import type { FamilyProfile, HomeEnvironment, SensitivityPreference } from '@/types/family';
import { clamp } from '@/lib/utils';

const INFILTRATION_BY_SEALING: Record<HomeEnvironment['windowSealing'], number> = {
  poor: 0.72,
  average: 0.52,
  tight: 0.34,
};

const COOKING_PM25_PENALTY: Record<HomeEnvironment['cookingFuel'], number> = {
  electric_induction: 2,
  gas: 11,
  solid_fuel: 36,
};

const SENSITIVITY_MULTIPLIER: Record<SensitivityPreference, number> = {
  none: 1.0,
  moderate: 1.25,
  high: 1.55,
};

export function estimateIndoorPm25(outdoorPm25: number, home: HomeEnvironment): number {
  const infiltration = INFILTRATION_BY_SEALING[home.windowSealing];
  const baseInfiltrated = outdoorPm25 * infiltration + COOKING_PM25_PENALTY[home.cookingFuel];

  const coverageRatio = home.hasHepaPurifier
    ? clamp((home.purifierCount * 45) / Math.max(home.squareMeters, 30), 0.2, 1.0)
    : 0;

  const filtrationEfficiency = home.hasHepaPurifier ? 0.68 * coverageRatio : 0;
  const plantBonus = Math.min(home.indoorPlantsCount * 0.005, 0.04);

  const estimated = baseInfiltrated * (1 - filtrationEfficiency - plantBonus);
  return Math.max(3, Math.round(estimated));
}

export interface GroupExposureResult {
  groupId: string;
  groupLabel: string;
  count: number;
  dailyInhaledUg: number;
  whoSafeRatio: number;
  riskTier: 'low' | 'moderate' | 'high' | 'critical';
}

function calculateGroupDose(
  outdoorPm25: number,
  indoorPm25: number,
  groupId: string,
  groupLabel: string,
  count: number,
  breathingRateM3PerHour: number,
  sensitivity: SensitivityPreference,
  outdoorMinutes: number,
  n95MaskOutdoor: boolean
): GroupExposureResult {
  const outdoorHours = clamp(outdoorMinutes / 60, 0, 12);
  const indoorHours = 24 - outdoorHours;
  const effectiveOutdoorPm25 = n95MaskOutdoor ? outdoorPm25 * 0.12 : outdoorPm25;

  const rawDoseUg =
    (outdoorHours * effectiveOutdoorPm25 + indoorHours * indoorPm25) * breathingRateM3PerHour;
  const adjustedScoreUg = Math.round(rawDoseUg * SENSITIVITY_MULTIPLIER[sensitivity]);

  const whoReferenceDailyUg = 15 * 24 * breathingRateM3PerHour;
  const whoSafeRatio = Number((rawDoseUg / whoReferenceDailyUg).toFixed(1));

  let riskTier: GroupExposureResult['riskTier'] = 'low';
  if (whoSafeRatio >= 4.0 || (sensitivity === 'high' && whoSafeRatio >= 2.5)) {
    riskTier = 'critical';
  } else if (whoSafeRatio >= 2.2) {
    riskTier = 'high';
  } else if (whoSafeRatio >= 1.2) {
    riskTier = 'moderate';
  }

  return {
    groupId,
    groupLabel,
    count,
    dailyInhaledUg: adjustedScoreUg,
    whoSafeRatio,
    riskTier,
  };
}

export interface HouseholdExposureSummary {
  outdoorPm25: number;
  indoorPm25: number;
  indoorReductionPercent: number;
  highestRiskGroup: GroupExposureResult | null;
  groupResults: GroupExposureResult[];
}

export function calculateHouseholdExposure(
  snapshot: AirQualitySnapshot,
  profile: FamilyProfile,
  n95MaskOutdoor = false
): HouseholdExposureSummary {
  const outdoorPm25 = snapshot.pollutants.pm25 ?? snapshot.hourly[0]?.pm25 ?? 25;
  const indoorPm25 = estimateIndoorPm25(outdoorPm25, profile.home);
  const indoorReductionPercent =
    outdoorPm25 > 0 ? Math.max(0, Math.round(((outdoorPm25 - indoorPm25) / outdoorPm25) * 100)) : 0;

  const groupResults: GroupExposureResult[] = [];
  if (profile.composition.childrenAndTeens > 0) {
    groupResults.push(
      calculateGroupDose(
        outdoorPm25,
        indoorPm25,
        'children',
        'Children & Teens',
        profile.composition.childrenAndTeens,
        0.48,
        profile.higherSensitivityPreference === 'none'
          ? 'moderate'
          : profile.higherSensitivityPreference,
        45,
        n95MaskOutdoor
      )
    );
  }
  if (profile.composition.adults > 0) {
    groupResults.push(
      calculateGroupDose(
        outdoorPm25,
        indoorPm25,
        'adults',
        'Adults',
        profile.composition.adults,
        0.65,
        profile.higherSensitivityPreference,
        60,
        n95MaskOutdoor
      )
    );
  }
  if (profile.composition.elderlyMembers > 0) {
    groupResults.push(
      calculateGroupDose(
        outdoorPm25,
        indoorPm25,
        'elderly',
        'Elderly Members',
        profile.composition.elderlyMembers,
        0.56,
        profile.higherSensitivityPreference === 'none'
          ? 'moderate'
          : profile.higherSensitivityPreference,
        30,
        n95MaskOutdoor
      )
    );
  }

  const highestRiskGroup =
    groupResults.reduce<GroupExposureResult | null>((highest, current) => {
      if (!highest || current.dailyInhaledUg > highest.dailyInhaledUg) {
        return current;
      }
      return highest;
    }, null) ?? null;

  return {
    outdoorPm25,
    indoorPm25,
    indoorReductionPercent,
    highestRiskGroup,
    groupResults,
  };
}
