import {
  EMISSION_FACTORS,
  type EmissionFactorRecord,
} from '@/data/knowledge-base/emission-factors';
import type { HourlyForecastPoint } from '@/types/air-quality';
import type { CommuteBaseline, CommuteMode } from '@/types/family';

export type ForecastWindowOption = 'morning_peak' | 'midday_dispersion' | 'evening_peak';

export interface CommuteImpactInput {
  oneWayDistanceKm: number;
  tripsPerDay: number;
  workingDaysPerWeek: number;
  currentMode: CommuteMode;
  alternativeMode: CommuteMode;
  currentOccupancy: number;
  alternativeOccupancy: number;
  currentOutdoorMinutesPerTrip: number;
  alternativeOutdoorMinutesPerTrip: number;
  forecastWindow: ForecastWindowOption;
  optionalWeeklyCostDelta?: number | null;
}

export interface ModeEmissionsBreakdown {
  mode: CommuteMode;
  label: string;
  factor: EmissionFactorRecord;
  occupancyApplied: number;
  weeklyDirectTailpipeKg: number;
  weeklyUpstreamLifecycleKg: number;
  weeklyTotalKg: number;
  monthlyTotalKg: number;
  formulaDescription: string;
}

export interface ExposureProxyComparison {
  hasPm25Forecast: boolean;
  windowLabel: string;
  windowPm25UgM3: number | null;
  baselineProxyUgHoursPerM3: number | null;
  alternativeProxyUgHoursPerM3: number | null;
  proxyDifferenceUgHoursPerM3: number | null;
  disclaimer: string;
}

export interface CommuteImpactResult {
  baseline: ModeEmissionsBreakdown;
  alternative: ModeEmissionsBreakdown;
  weeklyDifferenceKg: number;
  monthlyDifferenceKg: number;
  percentageDifference: number | null;
  exposure: ExposureProxyComparison;
  hazardousActiveTravelWarning: string | null;
  saferAlternatives: string[];
  optionalWeeklyCostDelta: number | null;
}

const WEEKS_PER_MONTH = 4.33;

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function calculateModeEmissions(
  mode: CommuteMode,
  oneWayDistanceKm: number,
  tripsPerDay: number,
  workingDaysPerWeek: number,
  rawOccupancy: number
): ModeEmissionsBreakdown {
  const factor = EMISSION_FACTORS[mode];
  const distance = sanitizeNonNegative(oneWayDistanceKm);
  const trips = sanitizeNonNegative(tripsPerDay);
  const days = Math.min(7, sanitizeNonNegative(workingDaysPerWeek));
  const occupancy = factor.supportsOccupancy
    ? Math.max(1, Math.round(Number.isFinite(rawOccupancy) ? rawOccupancy : 1))
    : 1;

  let weeklyDirect = 0;
  let weeklyUpstream = 0;
  let formulaDescription = '';

  if (factor.factorBasis === 'vehicle_km') {
    const weeklyVehicleKm = distance * trips * days;
    weeklyDirect = (weeklyVehicleKm * factor.directTailpipeKgPerUnit) / occupancy;
    weeklyUpstream = (weeklyVehicleKm * factor.upstreamLifecycleKgPerUnit) / occupancy;
    formulaDescription = `${distance} km × ${trips} trips/day × ${days} days × (${factor.directTailpipeKgPerUnit} tailpipe + ${factor.upstreamLifecycleKgPerUnit} upstream) ÷ ${occupancy} occupancy`;
  } else if (factor.factorBasis === 'passenger_km') {
    const weeklyPassengerKm = distance * trips * days;
    weeklyDirect = weeklyPassengerKm * factor.directTailpipeKgPerUnit;
    weeklyUpstream = weeklyPassengerKm * factor.upstreamLifecycleKgPerUnit;
    formulaDescription = `${distance} km × ${trips} trips/day × ${days} days × (${factor.directTailpipeKgPerUnit} tailpipe + ${factor.upstreamLifecycleKgPerUnit} upstream) per passenger-km`;
  } else {
    weeklyDirect = days * factor.directTailpipeKgPerUnit;
    weeklyUpstream = days * factor.upstreamLifecycleKgPerUnit;
    formulaDescription = `${days} work-days × ${factor.upstreamLifecycleKgPerUnit} kg CO2e/day (home energy estimate)`;
  }

  const weeklyDirectTailpipeKg = Number(weeklyDirect.toFixed(2));
  const weeklyUpstreamLifecycleKg = Number(weeklyUpstream.toFixed(2));
  const weeklyTotalKg = Number((weeklyDirect + weeklyUpstream).toFixed(2));
  const monthlyTotalKg = Number((weeklyTotalKg * WEEKS_PER_MONTH).toFixed(2));

  return {
    mode,
    label: factor.label,
    factor,
    occupancyApplied: occupancy,
    weeklyDirectTailpipeKg,
    weeklyUpstreamLifecycleKg,
    weeklyTotalKg,
    monthlyTotalKg,
    formulaDescription,
  };
}

function getWindowPm25(
  hourly: HourlyForecastPoint[],
  window: ForecastWindowOption
): { label: string; pm25: number | null } {
  const labels: Record<ForecastWindowOption, string> = {
    morning_peak: 'Morning Peak (07:00–10:00)',
    midday_dispersion: 'Midday Dispersion (13:00–16:00)',
    evening_peak: 'Evening Peak (18:00–21:00)',
  };

  if (hourly.length === 0) {
    return { label: labels[window], pm25: null };
  }

  const targetHours =
    window === 'morning_peak'
      ? [7, 8, 9, 10]
      : window === 'midday_dispersion'
        ? [13, 14, 15, 16]
        : [18, 19, 20, 21];

  const matching = hourly.filter((pt) => targetHours.includes(new Date(pt.timestamp).getHours()));
  const sample = matching.length > 0 ? matching : hourly;
  const avgPm25 = sample.reduce((sum, p) => sum + p.pm25, 0) / sample.length;

  return {
    label: labels[window],
    pm25: Number(avgPm25.toFixed(1)),
  };
}

export function evaluateCommuteImpact(
  input: CommuteImpactInput,
  hourly: HourlyForecastPoint[],
  currentAqi: number | null
): CommuteImpactResult {
  const baseline = calculateModeEmissions(
    input.currentMode,
    input.oneWayDistanceKm,
    input.tripsPerDay,
    input.workingDaysPerWeek,
    input.currentOccupancy
  );
  const alternative = calculateModeEmissions(
    input.alternativeMode,
    input.oneWayDistanceKm,
    input.tripsPerDay,
    input.workingDaysPerWeek,
    input.alternativeOccupancy
  );

  // Positive difference = savings; negative difference = alternative emits MORE
  const weeklyDifferenceKg = Number(
    (baseline.weeklyTotalKg - alternative.weeklyTotalKg).toFixed(2)
  );
  const monthlyDifferenceKg = Number((weeklyDifferenceKg * WEEKS_PER_MONTH).toFixed(2));
  const percentageDifference =
    baseline.weeklyTotalKg > 0
      ? Number(((weeklyDifferenceKg / baseline.weeklyTotalKg) * 100).toFixed(1))
      : null;

  const windowInfo = getWindowPm25(hourly, input.forecastWindow);
  const trips = sanitizeNonNegative(input.tripsPerDay);
  const days = Math.min(7, sanitizeNonNegative(input.workingDaysPerWeek));
  const baseHours = (sanitizeNonNegative(input.currentOutdoorMinutesPerTrip) / 60) * trips * days;
  const altHours =
    (sanitizeNonNegative(input.alternativeOutdoorMinutesPerTrip) / 60) * trips * days;

  const hasPm25Forecast = windowInfo.pm25 !== null;
  const baselineProxy =
    windowInfo.pm25 !== null ? Number((windowInfo.pm25 * baseHours).toFixed(1)) : null;
  const alternativeProxy =
    windowInfo.pm25 !== null ? Number((windowInfo.pm25 * altHours).toFixed(1)) : null;
  const proxyDiff =
    baselineProxy !== null && alternativeProxy !== null
      ? Number((baselineProxy - alternativeProxy).toFixed(1))
      : null;

  const isActiveTravel =
    input.alternativeMode === 'bicycle' ||
    input.alternativeMode === 'walk' ||
    input.alternativeMode === 'motorcycle';
  const isHighPollution = currentAqi !== null && currentAqi >= 151;

  const hazardousActiveTravelWarning =
    isActiveTravel && isHighPollution
      ? `Safety Priority: Current US AQI (${currentAqi}) is unhealthy. Do not switch to open-air walking, cycling, or motorcycling solely to lower carbon emissions.`
      : null;

  const saferAlternatives = isHighPollution
    ? [
        'Postpone non-essential trips until afternoon dispersion or use Work From Home where flexible.',
        'Choose enclosed Metro / electric rail with a fitted N95/FFP2 respirator on platforms.',
        'Coordinate a shared carpool with windows closed and cabin air set to recirculate.',
      ]
    : [
        'Combine errands into fewer weekly trips.',
        'Prefer off-arterial side streets when walking or cycling.',
      ];

  return {
    baseline,
    alternative,
    weeklyDifferenceKg,
    monthlyDifferenceKg,
    percentageDifference,
    exposure: {
      hasPm25Forecast,
      windowLabel: windowInfo.label,
      windowPm25UgM3: windowInfo.pm25,
      baselineProxyUgHoursPerM3: baselineProxy,
      alternativeProxyUgHoursPerM3: alternativeProxy,
      proxyDifferenceUgHoursPerM3: proxyDiff,
      disclaimer:
        'Simplified ambient concentration-time proxy (µg·h/m³ = PM2.5 × outdoor hours). It is NOT inhaled dose, indoor exposure, medical risk, or a personal sensor measurement.',
    },
    hazardousActiveTravelWarning,
    saferAlternatives,
    optionalWeeklyCostDelta: input.optionalWeeklyCostDelta ?? null,
  };
}

export interface CommuteComparisonRow {
  mode: CommuteMode;
  label: string;
  weeklyDirectKg: number;
  weeklyUpstreamKg: number;
  weeklyTotalKg: number;
  co2eSavingsPercentVsBaseline: number | null;
  smogSuitability: 'optimal' | 'caution_mask' | 'avoid_peak_smog';
}

export function compareCommuteModes(
  baseline: CommuteBaseline,
  currentAqi: number
): CommuteComparisonRow[] {
  const baseCalc = calculateModeEmissions(
    baseline.primaryMode,
    baseline.oneWayDistanceKm,
    2,
    baseline.daysPerWeek,
    1
  );

  return (Object.keys(EMISSION_FACTORS) as CommuteMode[]).map((mode) => {
    const calc = calculateModeEmissions(
      mode,
      baseline.oneWayDistanceKm,
      2,
      baseline.daysPerWeek,
      mode === 'carpool' ? 3 : 1
    );
    const co2eSavingsPercentVsBaseline =
      baseCalc.weeklyTotalKg > 0
        ? Math.round(((baseCalc.weeklyTotalKg - calc.weeklyTotalKg) / baseCalc.weeklyTotalKg) * 100)
        : null;

    let smogSuitability: CommuteComparisonRow['smogSuitability'] = 'optimal';
    if ((mode === 'bicycle' || mode === 'walk' || mode === 'motorcycle') && currentAqi >= 151) {
      smogSuitability = 'avoid_peak_smog';
    } else if (
      (mode === 'bicycle' || mode === 'walk' || mode === 'motorcycle') &&
      currentAqi >= 101
    ) {
      smogSuitability = 'caution_mask';
    }

    return {
      mode,
      label: calc.label,
      weeklyDirectKg: calc.weeklyDirectTailpipeKg,
      weeklyUpstreamKg: calc.weeklyUpstreamLifecycleKg,
      weeklyTotalKg: calc.weeklyTotalKg,
      co2eSavingsPercentVsBaseline,
      smogSuitability,
    };
  });
}
