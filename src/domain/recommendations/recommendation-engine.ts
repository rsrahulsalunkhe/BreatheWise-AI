import type { AirQualitySnapshot, HourlyForecastPoint } from '@/types/air-quality';
import type { FamilyProfile } from '@/types/family';
import type { AssistantActionCard } from '@/types/assistant';
import { findLowestExposureWindow } from '@/domain/air-quality/aqi';
import { formatHourLabel } from '@/lib/utils';

export type RecommendationDomain =
  | 'school_commute'
  | 'office_commute'
  | 'outdoor_exercise'
  | 'shopping_errands'
  | 'cooking_cleaning'
  | 'window_ventilation'
  | 'indoor_filtration'
  | 'shared_transport'
  | 'anti_idling';

export type RecommendationPriorityLevel = 1 | 2 | 3 | 4 | 5;

export const PRIORITY_LABELS: Record<RecommendationPriorityLevel, string> = {
  1: 'P1 · Immediate Safety Precaution',
  2: 'P2 · Sensitive Member Protection',
  3: 'P3 · Exposure Reduction',
  4: 'P4 · Practical Low-Emission Alternative',
  5: 'P5 · Affordability & Convenience',
};

export interface StructuredRecommendation {
  id: string;
  domain: RecommendationDomain;
  title: string;
  action: string;
  priority: RecommendationPriorityLevel;
  priorityLabel: string;
  applicableMembers: string[];
  suggestedTimeWindow: string;
  reason: string;
  expectedBenefit: string;
  evidenceSourceIds: string[];
  assumptions: string[];
  limitations: string[];
  alternatives: string[];
}

export interface RecommendationEngineInput {
  snapshot: AirQualitySnapshot;
  hourly: HourlyForecastPoint[];
  profile: FamilyProfile;
  isStaleData?: boolean;
}

function getApplicableGroups(profile: FamilyProfile): string[] {
  const groups: string[] = [];
  if (profile.composition.childrenAndTeens > 0) groups.push('Children & Teens');
  if (profile.composition.adults > 0) groups.push('Adults');
  if (profile.composition.elderlyMembers > 0) groups.push('Elderly Members');
  return groups.length > 0 ? groups : ['Household'];
}

export function buildPersonalizedRecommendations({
  snapshot,
  hourly,
  profile,
  isStaleData = false,
}: RecommendationEngineInput): StructuredRecommendation[] {
  const recommendations: StructuredRecommendation[] = [];
  const hasChildren = profile.composition.childrenAndTeens > 0;
  const hasElderly = profile.composition.elderlyMembers > 0;
  const hasSensitiveMembers =
    hasChildren || hasElderly || profile.higherSensitivityPreference !== 'none';

  const conservativeData = isStaleData || snapshot.missingPollutants.length > 0;
  // Treat stale or incomplete data conservatively by adding a +25 US AQI safety margin
  const effectiveAqi = conservativeData ? snapshot.aqi + 25 : snapshot.aqi;

  const bestWindow = findLowestExposureWindow(hourly);
  const bestWindowLabel = bestWindow
    ? `${formatHourLabel(bestWindow.startTimestamp)}–${formatHourLabel(bestWindow.endTimestamp)}`
    : '13:00–16:00';
  const bestWindowAqi = bestWindow?.averageAqi ?? effectiveAqi;

  const isSevereOrUnhealthy = effectiveAqi >= 151;
  const isSensitiveThreshold = effectiveAqi >= 101;
  // Outdoor exercise is genuinely favorable only when AQI <= 50 (sensitive) or <= 100 (non-sensitive)
  const exerciseFavorableThreshold = hasSensitiveMembers ? 50 : 100;
  const isBestWindowGenuinelyFavorable = bestWindowAqi <= exerciseFavorableThreshold;

  const staleLimitation = conservativeData
    ? ['Data is stale or missing pollutant fields; precaution level was conservatively increased.']
    : [];

  const modelLimitation =
    'Open-Meteo provides regional model estimates, not street-level or indoor sensor readings.';

  // 1. School Commuting (only if household has children/teens)
  if (hasChildren && profile.schedules.schoolSchedule !== 'none') {
    const isRigid = profile.schedules.schoolSchedule === 'rigid_morning';
    recommendations.push({
      id: 'rec-school-commute',
      domain: 'school_commute',
      title: isSevereOrUnhealthy
        ? 'Protected Morning School Transit'
        : 'Low-Exposure School Commute',
      action: isSevereOrUnhealthy
        ? isRigid
          ? 'Use enclosed transit (or carpool with AC on recirculation) and equip children with well-fitted N95/KN95 masks for outdoor gate waiting.'
          : 'Delay departure until mid-morning dispersion or arrange remote study if permitted.'
        : 'Prefer side-street walking routes away from arterial traffic and avoid idling near school gates.',
      priority: isSensitiveThreshold ? 1 : 2,
      priorityLabel: PRIORITY_LABELS[isSensitiveThreshold ? 1 : 2],
      applicableMembers: ['Children & Teens'],
      suggestedTimeWindow: isRigid ? '07:15–08:30 (Fixed Bell Schedule)' : bestWindowLabel,
      reason:
        'Children breathe more air per kg of body weight and morning thermal inversions concentrate vehicle exhaust near school corridors.',
      expectedBenefit: 'Substantially lowers inhaled fine particulates during morning transit.',
      evidenceSourceIds: ['WHO-AQG-2021', 'CDC-NIOSH-RESPIRATOR'],
      assumptions: [
        isRigid
          ? 'School start time cannot be shifted.'
          : 'Household has flexibility in morning arrival.',
      ],
      limitations: [modelLimitation, ...staleLimitation],
      alternatives: [
        'If N95 respirators do not fit younger children securely, minimize outdoor gate wait time to under 3 minutes.',
        'Coordinate a 3-family carpool with cabin air recirculation on.',
      ],
    });
  }

  // 2. Office Commuting (when adults commute)
  if (profile.composition.adults > 0 && profile.schedules.officeSchedule !== 'remote_only') {
    const canWfh = profile.schedules.workFromHomeFlexibility !== 'none';
    const isRigidOffice = profile.schedules.officeSchedule === 'rigid_peak';
    const safetyOverridesActiveTravel =
      isSevereOrUnhealthy &&
      (profile.commute.primaryMode === 'bicycle' ||
        profile.commute.primaryMode === 'walk' ||
        profile.commute.primaryMode === 'motorcycle');

    recommendations.push({
      id: 'rec-office-commute',
      domain: 'office_commute',
      title: safetyOverridesActiveTravel
        ? 'Pause Open-Air Cycling/Walking for Safety'
        : canWfh && isSensitiveThreshold
          ? 'Use Remote Work Flexibility on High-Smog Days'
          : 'Shift Office Commute to Enclosed Electric Transit',
      action: safetyOverridesActiveTravel
        ? 'Prioritize respiratory safety over zero-emission cycling/walking today: switch to enclosed Metro/electric rail or remote work.'
        : canWfh && isSensitiveThreshold
          ? 'Use a work-from-home day during this smog episode to eliminate both peak-hour exposure and commute emissions.'
          : isRigidOffice
            ? 'Take electric Metro/rail or carpool with cabin recirculation during fixed peak hours, wearing an N95/FFP2 respirator on platforms.'
            : `Shift arrival to ${bestWindowLabel} and travel via electric rail/metro rather than a solo combustion vehicle.`,
      priority: safetyOverridesActiveTravel ? 1 : 4,
      priorityLabel: PRIORITY_LABELS[safetyOverridesActiveTravel ? 1 : 4],
      applicableMembers: ['Adults'],
      suggestedTimeWindow: isRigidOffice ? 'Fixed Office Hours' : bestWindowLabel,
      reason: safetyOverridesActiveTravel
        ? 'Vigorous open-air cycling or walking at high US AQI increases deep lung particulate deposition; personal safety overrides emission savings.'
        : 'Cold-start winter commuting increases NOx and PM2.5; electric rail or remote work cuts both exposure and tailpipe emissions.',
      expectedBenefit: 'Reduces peak commute exposure while cutting weekly tailpipe emissions.',
      evidenceSourceIds: ['WHO-AQG-2021', 'EPA-AQI-GUIDE'],
      assumptions: [`Usual commute distance: ${profile.commute.oneWayDistanceKm} km one-way.`],
      limitations: [
        'Metro/rail availability depends on local corridor coverage.',
        modelLimitation,
        ...staleLimitation,
      ],
      alternatives: [
        'If combustion car travel is unavoidable, keep windows closed, set ventilation to recirculate, and avoid idling.',
      ],
    });
  }

  // 3. Outdoor Exercise (never recommend just because an hour is the lowest AQI of the day!)
  if (profile.outdoorExercisePreference !== 'none') {
    const isVigorous = profile.outdoorExercisePreference === 'vigorous_run_cycle';
    const exercisePriority: RecommendationPriorityLevel = isSevereOrUnhealthy
      ? 1
      : hasSensitiveMembers && isSensitiveThreshold
        ? 2
        : 3;

    recommendations.push({
      id: 'rec-outdoor-exercise',
      domain: 'outdoor_exercise',
      title: isBestWindowGenuinelyFavorable
        ? 'Favorable Window for Outdoor Activity'
        : 'Move Exercise Indoors (Even Cleanest Hour Is Unfavorable)',
      action: isBestWindowGenuinelyFavorable
        ? `Schedule ${isVigorous ? 'moderate-to-vigorous' : 'light'} outdoor activity during ${bestWindowLabel} (~${bestWindowAqi} US AQI).`
        : `Do not exercise outdoors today—even the lowest-AQI window (${bestWindowLabel}, ~${bestWindowAqi} US AQI) is relatively better than peak smog but still above favorable levels (${exerciseFavorableThreshold} US AQI). Switch to indoor stretching or low-intensity home movement.`,
      priority: exercisePriority,
      priorityLabel: PRIORITY_LABELS[exercisePriority],
      applicableMembers: getApplicableGroups(profile),
      suggestedTimeWindow: isBestWindowGenuinelyFavorable ? bestWindowLabel : 'Indoor Any Time',
      reason: isBestWindowGenuinelyFavorable
        ? 'Forecasted US AQI falls within genuinely favorable limits for your household sensitivity.'
        : 'Distinguishing relatively better hours from genuinely favorable air prevents high-ventilation particulate exposure during winter smog.',
      expectedBenefit: 'Avoids elevated deep-lung particulate intake during heavy breathing.',
      evidenceSourceIds: ['EPA-AQI-GUIDE', 'WHO-AQG-2021'],
      assumptions: [
        `Household exercise preference: ${profile.outdoorExercisePreference.replace('_', ' ')}.`,
      ],
      limitations: [modelLimitation, ...staleLimitation],
      alternatives: [
        'Substitute with indoor bodyweight mobility, yoga, or stair walking in a filtered room.',
      ],
    });
  }

  // 4. Elderly / Sensitive Precautions & Shopping/Errands
  recommendations.push({
    id: 'rec-shopping-errands',
    domain: 'shopping_errands',
    title: hasElderly
      ? 'Protect Older Adults: Consolidate & Shift Errands'
      : 'Consolidate Errands into Dispersion Window',
    action: hasElderly
      ? `Have non-sensitive adults handle essential shopping during ${bestWindowLabel} (~${bestWindowAqi} US AQI) or use consolidated delivery so older adults remain indoors.`
      : `Batch grocery and pharmacy errands into a single trip during ${bestWindowLabel} (~${bestWindowAqi} US AQI) to avoid morning/evening inversion peaks.`,
    priority: hasElderly && isSensitiveThreshold ? 2 : 3,
    priorityLabel: PRIORITY_LABELS[hasElderly && isSensitiveThreshold ? 2 : 3],
    applicableMembers: hasElderly ? ['Elderly Members', 'Adults'] : getApplicableGroups(profile),
    suggestedTimeWindow: bestWindowLabel,
    reason: hasElderly
      ? 'Older adults face heightened cardiovascular and respiratory strain during elevated PM2.5 episodes.'
      : 'Batching trips into the afternoon dispersion dip lowers cumulative street-level exposure and cold-start trips.',
    expectedBenefit: 'Minimizes total time spent in street-level traffic plumes.',
    evidenceSourceIds: ['WHO-AQG-2021', 'EPA-AQI-GUIDE'],
    assumptions: ['Essential errands can be batched or delegated within the household.'],
    limitations: [modelLimitation, ...staleLimitation],
    alternatives: [
      'If an errand must happen during peak hours, wear a fitted N95/FFP2 respirator and choose off-arterial paths.',
    ],
  });

  // 5. Cooking & Cleaning
  const isCombustionCooking = profile.home.cookingFuel !== 'electric_induction';
  recommendations.push({
    id: 'rec-cooking-cleaning',
    domain: 'cooking_cleaning',
    title: isCombustionCooking
      ? 'Cut Indoor NO2 & Smoke During Cooking & Cleaning'
      : 'Low-Dust Cleaning & Kitchen Exhaust Routine',
    action: isCombustionCooking
      ? 'Run an externally vented exhaust fan 5 minutes before and 15 minutes after cooking, cook with lids on, use electric kettles where available, and damp-mop floors instead of dry sweeping.'
      : 'Use damp mopping instead of dry sweeping or vacuuming without HEPA, and avoid burning incense, candles, or mosquito coils.',
    priority: isCombustionCooking ? 2 : 3,
    priorityLabel: PRIORITY_LABELS[isCombustionCooking ? 2 : 3],
    applicableMembers: getApplicableGroups(profile),
    suggestedTimeWindow: 'Meal Prep & Morning Cleaning',
    reason: isCombustionCooking
      ? 'Gas and solid-fuel cooking create sharp indoor NO2 and ultrafine particle spikes that compound outdoor smog.'
      : 'Dry sweeping resuspends settled PM2.5/PM10 indoors without removing it.',
    expectedBenefit: 'Prevents avoidable indoor particulate and NO2 spikes at zero cost.',
    evidenceSourceIds: ['LBNL-COOKING-IAQ', 'ASHRAE-241'],
    assumptions: [`Primary cooking fuel: ${profile.home.cookingFuel.replace('_', ' ')}.`],
    limitations: ['Effectiveness of exhaust fans depends on whether the hood vents outdoors.'],
    alternatives: [
      'If no vented exhaust hood exists, crack a leeward kitchen window briefly during active frying only.',
    ],
  });

  // 6. Window Ventilation
  recommendations.push({
    id: 'rec-window-ventilation',
    domain: 'window_ventilation',
    title: isSevereOrUnhealthy
      ? 'Keep Windows Sealed During Inversion Peaks'
      : 'Timed Afternoon Cross-Ventilation',
    action: isSevereOrUnhealthy
      ? 'Keep exterior windows and balcony doors closed; seal obvious door gaps with rolled towels or weather-stripping. Ventilate only briefly (10–15 min) if indoor air feels stale during the afternoon dip.'
      : `Open opposite windows for 15–20 minutes during ${bestWindowLabel} (~${bestWindowAqi} US AQI) to refresh indoor air, then close before evening inversion.`,
    priority: isSevereOrUnhealthy ? 2 : 3,
    priorityLabel: PRIORITY_LABELS[isSevereOrUnhealthy ? 2 : 3],
    applicableMembers: getApplicableGroups(profile),
    suggestedTimeWindow: bestWindowLabel,
    reason:
      'Uncontrolled morning and evening ventilation pulls peak inversion smog directly into sleeping and living areas.',
    expectedBenefit: 'Reduces outdoor-to-indoor particulate infiltration at zero cost.',
    evidenceSourceIds: ['ASHRAE-241', 'EPA-AQI-GUIDE'],
    assumptions: [`Window sealing quality: ${profile.home.windowSealing}.`],
    limitations: ['Tightly sealed rooms without mechanical ventilation require brief CO2 refresh.'],
    alternatives: ['Use interior door gaps sealed with damp or dry cloth strips at night.'],
  });

  // 7. Indoor Filtration (never assume household can buy an air purifier!)
  const hasPurifier = profile.home.hasHepaPurifier && profile.home.purifierCount > 0;
  const isBudgetConstrained = profile.budgetPreference === 'constrained';
  recommendations.push({
    id: 'rec-indoor-filtration',
    domain: 'indoor_filtration',
    title: hasPurifier
      ? 'Prioritize Existing HEPA Purifier in Primary Sleeping Zone'
      : isBudgetConstrained
        ? 'Zero-Cost Clean-Air Room & Community Refuge Strategy'
        : 'Establish a Filtered Clean-Air Room',
    action: hasPurifier
      ? `Run your ${profile.home.purifierCount} existing HEPA purifier(s) continuously in the bedroom used by ${
          hasElderly || hasChildren ? 'children or older adults' : 'the household'
        } with doors closed.`
      : isBudgetConstrained
        ? 'Designate one interior room with the fewest exterior drafts as a clean-air zone using zero-cost gap sealing and damp-dusting, and use local public clean-air refuges during severe alerts.'
        : 'Consider a single properly sized True HEPA unit (or DIY MERV-13 box-fan filter) for the primary bedroom; meanwhile, seal drafts and avoid indoor smoke.',
    priority: hasSensitiveMembers ? 2 : 5,
    priorityLabel: PRIORITY_LABELS[hasSensitiveMembers ? 2 : 5],
    applicableMembers: getApplicableGroups(profile),
    suggestedTimeWindow: 'Overnight & Peak Smog Hours',
    reason: hasPurifier
      ? 'Concentrating existing filtration in one closed bedroom maximizes air changes per hour during sleep.'
      : 'Clean-air zoning and zero-cost source control reduce indoor exposure without requiring equipment purchases.',
    expectedBenefit: 'Lowers overnight cumulative particulate exposure in sleeping quarters.',
    evidenceSourceIds: ['ASHRAE-241', 'WHO-AQG-2021'],
    assumptions: [
      `Budget preference: ${profile.budgetPreference}; HEPA purifiers available: ${profile.home.purifierCount}.`,
    ],
    limitations: [
      'Air purifiers do not remove gaseous CO2; brief daytime refresh may still be needed.',
    ],
    alternatives: [
      'Visit filtered public libraries or community clean-air hubs during severe AQI > 250 episodes.',
    ],
  });

  // 8. Shared Transportation & 9. Anti-Idling
  recommendations.push({
    id: 'rec-shared-transport',
    domain: 'shared_transport',
    title: 'Replace Solo Combustion Trips with Shared Transit',
    action:
      'Combine neighborhood errands or school runs into shared metro, bus, or 3-household carpools to cut per-person tailpipe emissions.',
    priority: 4,
    priorityLabel: PRIORITY_LABELS[4],
    applicableMembers: ['Adults'],
    suggestedTimeWindow: 'Daily Commute & Errands',
    reason: 'Shared transit reduces cold-start combustion vehicles on residential corridors.',
    expectedBenefit: 'Lowers neighborhood NO2 and CO2e per kilometer traveled.',
    evidenceSourceIds: ['CPCB-INDIA', 'WHO-AQG-2021'],
    assumptions: [`Current primary mode: ${profile.commute.primaryMode.replace('_', ' ')}.`],
    limitations: ['Transit frequency varies by ward and time of day.'],
    alternatives: ['Batch two days of errands into a single weekly trip.'],
  });

  recommendations.push({
    id: 'rec-anti-idling',
    domain: 'anti_idling',
    title: 'Eliminate Vehicle Idling at Gates & Signals',
    action:
      'Switch off vehicle engines when waiting longer than 30 seconds at school gates, markets, or railway crossings.',
    priority: 5,
    priorityLabel: PRIORITY_LABELS[5],
    applicableMembers: ['Adults'],
    suggestedTimeWindow: 'All Vehicle Stops',
    reason:
      'Idling engines emit concentrated exhaust directly at pedestrian and child breathing height.',
    expectedBenefit: 'Saves fuel and immediately cuts localized tailpipe plumes.',
    evidenceSourceIds: ['EPA-AQI-GUIDE', 'CPCB-INDIA'],
    assumptions: ['Applies whenever household uses or rides in motorized vehicles.'],
    limitations: ['Requires driver cooperation in hired cabs or shared rides.'],
    alternatives: ['Ask drivers to park 100m away from crowded school gates.'],
  });

  return recommendations.sort((a, b) => a.priority - b.priority);
}

export interface RoutineSlot {
  id: string;
  timeBlock: string;
  title: string;
  status: 'avoid_outdoors' | 'best_window' | 'indoor_focus' | 'mask_required';
  recommendation: string;
  impactExplanation: string;
  exposureDelta: string;
}

export function generateDailyRoutinePlan(
  snapshot: AirQualitySnapshot,
  profile: FamilyProfile
): RoutineSlot[] {
  const bestWindow = findLowestExposureWindow(snapshot.hourly);
  const hasSensitive =
    profile.composition.childrenAndTeens > 0 ||
    profile.composition.elderlyMembers > 0 ||
    profile.higherSensitivityPreference !== 'none';
  const windowLabel = bestWindow
    ? `${formatHourLabel(bestWindow.startTimestamp)}–${formatHourLabel(bestWindow.endTimestamp)}`
    : '13:30–16:00';

  const morningStatus: RoutineSlot['status'] =
    snapshot.aqi >= 151 ? 'avoid_outdoors' : 'mask_required';

  return [
    {
      id: 'slot-morning',
      timeBlock: '06:30 – 09:30 (Morning Inversion Peak)',
      title:
        profile.schedules.schoolSchedule === 'rigid_morning'
          ? 'Protected School & Work Departure'
          : 'Morning Indoor Protection',
      status: morningStatus,
      recommendation:
        snapshot.aqi >= 151
          ? `Keep windows sealed${
              profile.home.hasHepaPurifier ? ', run HEPA purifiers,' : ''
            } and use enclosed transit or fitted N95/FFP2 masks for unavoidable rigid-schedule travel.`
          : 'Moderate morning trapping; prefer low-traffic side streets and avoid strenuous outdoor jogging.',
      impactExplanation:
        'Morning cold-air trapping keeps PM2.5 and cold-start traffic NO2 near breathing height.',
      exposureDelta: hasSensitive ? 'High Priority: Sensitive Household' : 'Exposure Reduction',
    },
    {
      id: 'slot-midday',
      timeBlock: `${windowLabel} (Afternoon Dispersion)`,
      title: 'Batched Errands & Brief Air Refresh',
      status: 'best_window',
      recommendation: bestWindow
        ? `Relatively cleaner window (~${bestWindow.averageAqi} US AQI, ${bestWindow.peakReductionPercent}% lower than peak). Batch essential errands here; only exercise outdoors if US AQI is below ${
            hasSensitive ? 50 : 100
          }.`
        : 'Schedule essential errands during mid-afternoon solar warming when the boundary layer lifts.',
      impactExplanation:
        'Solar heating expands the atmospheric mixing layer, diluting street-level particulates.',
      exposureDelta: bestWindow
        ? `-${bestWindow.peakReductionPercent}% vs peak smog`
        : 'Lower than peak',
    },
    {
      id: 'slot-cooking',
      timeBlock: '17:30 – 20:00 (Evening Cooking & Traffic)',
      title: 'Low-Emission Kitchen & Indoor Air Care',
      status: 'indoor_focus',
      recommendation:
        profile.home.cookingFuel !== 'electric_induction'
          ? 'Run externally vented exhaust fan 5 mins before and 15 mins after cooking; keep lids on pots and damp-mop dust.'
          : 'Avoid incense/candles and close balcony gaps before evening inversion sets in.',
      impactExplanation:
        'Combustion cooking and evening inversion overlap to create the highest 24-hour indoor-outdoor pollutant spike.',
      exposureDelta: 'Cuts indoor NO2 & PM2.5 spikes',
    },
    {
      id: 'slot-night',
      timeBlock: '21:00 – 06:00 (Overnight Recovery)',
      title: 'Clean-Air Sleep Zone',
      status: 'indoor_focus',
      recommendation: profile.home.hasHepaPurifier
        ? 'Run existing HEPA purifier in the primary sleeping room with doors closed.'
        : 'Close bedroom windows and seal door gaps to limit overnight smog infiltration.',
      impactExplanation: '8 hours of lower-particulate sleep reduces cumulative daily PM2.5 load.',
      exposureDelta: 'Overnight exposure reduction',
    },
  ];
}

export function generatePrioritizedActions(
  snapshot: AirQualitySnapshot,
  profile: FamilyProfile,
  isStaleData = false
): AssistantActionCard[] {
  const structured = buildPersonalizedRecommendations({
    snapshot,
    hourly: snapshot.hourly,
    profile,
    isStaleData,
  });

  const domainToRoute: Record<RecommendationDomain, string> = {
    school_commute: '/planner',
    office_commute: '/commute',
    outdoor_exercise: '/planner',
    shopping_errands: '/planner',
    cooking_cleaning: '/indoor-air',
    window_ventilation: '/indoor-air',
    indoor_filtration: '/indoor-air',
    shared_transport: '/commute',
    anti_idling: '/community',
  };

  const domainToCategory: Record<RecommendationDomain, AssistantActionCard['category']> = {
    school_commute: 'routine',
    office_commute: 'commute',
    outdoor_exercise: 'routine',
    shopping_errands: 'routine',
    cooking_cleaning: 'indoor',
    window_ventilation: 'indoor',
    indoor_filtration: 'indoor',
    shared_transport: 'commute',
    anti_idling: 'community',
  };

  return structured.map((rec) => ({
    id: rec.id,
    title: rec.title,
    category: domainToCategory[rec.domain],
    priority: rec.priority === 1 ? 'critical' : rec.priority <= 3 ? 'recommended' : 'optional',
    directImpact: `${rec.action} (${rec.expectedBenefit})`,
    impactDimensions: [
      {
        metric: 'Applies to',
        delta: rec.applicableMembers.join(', '),
        explanation: rec.reason,
      },
      {
        metric: 'Best window',
        delta: rec.suggestedTimeWindow,
        explanation: rec.alternatives[0] ?? rec.reason,
      },
    ],
    targetRoute: domainToRoute[rec.domain],
  }));
}
