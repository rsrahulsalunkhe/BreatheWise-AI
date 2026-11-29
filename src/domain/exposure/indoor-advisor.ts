import type { AirQualitySnapshot } from '@/types/air-quality';
import type { FamilyProfile } from '@/types/family';
import type { IndoorAssessment, IndoorRecommendation } from '@/types/indoor';

export interface IndoorMeasurementStatus {
  measured: boolean;
  displayValue: string;
  sourceLabel: string;
}

export function getIndoorMeasurementStatus(
  manualIndoorPm25: number | null
): IndoorMeasurementStatus {
  if (manualIndoorPm25 === null) {
    return {
      measured: false,
      displayValue: 'Indoor air quality not measured.',
      sourceLabel: 'No indoor sensor connected',
    };
  }
  return {
    measured: true,
    displayValue: `${Math.round(manualIndoorPm25)} µg/m³ PM2.5`,
    sourceLabel: 'User-entered data',
  };
}

function getRelevantHouseholdGroups(profile: FamilyProfile): string[] {
  const groups: string[] = [];
  if (profile.composition.childrenAndTeens > 0) groups.push('Children & Teens');
  if (profile.composition.elderlyMembers > 0) groups.push('Elderly Members');
  if (profile.composition.adults > 0) groups.push('Adults');
  return groups.length > 0 ? groups : ['All Household Members'];
}

export function generateIndoorRecommendations(
  assessment: IndoorAssessment,
  profile: FamilyProfile,
  outdoorSnapshot: Pick<AirQualitySnapshot, 'aqi'> | null
): IndoorRecommendation[] {
  const relevantMembers = getRelevantHouseholdGroups(profile);
  const outdoorAqi = outdoorSnapshot?.aqi ?? null;
  const isSevereOutdoor = outdoorAqi !== null && outdoorAqi >= 151;
  const isSevereActive = assessment.severeSmogMode || isSevereOutdoor;
  const isBudgetConstrained = assessment.budget === 'constrained';

  const recs: IndoorRecommendation[] = [];

  // 1. No-cost actions (smoke, incense, candles)
  const hasSmokeOrIncense =
    assessment.smokingExposure !== 'none' || assessment.incenseOrCandleUsage !== 'never';
  recs.push({
    id: 'ind-no-cost-smoke',
    category: 'no_cost',
    categoryLabel: 'No-Cost Actions',
    whatToDo: hasSmokeOrIncense
      ? 'Pause burning incense, candles, and mosquito coils indoors, and keep all tobacco or vaping strictly outdoors away from open doors and windows.'
      : 'Maintain a zero-combustion indoor policy—avoid incense, scented candles, and indoor smoking during smog episodes.',
    whyItHelps:
      'Indoor smoke, incense, and candles release concentrated fine particulates (PM2.5) and volatile irritants directly into living spaces.',
    costCategory: 'No Cost',
    relevantMembers,
    limitations: [
      'Eliminating indoor smoke prevents new emissions but does not remove outdoor smog that has already infiltrated.',
    ],
    evidenceSourceId: 'WHO-AQG-2021',
    severePriority: 1,
  });

  // 2. Low-cost improvements
  recs.push({
    id: 'ind-low-cost-drafts',
    category: 'low_cost',
    categoryLabel: 'Low-Cost Improvements',
    whatToDo:
      'Place removable door sweeps or rolled towels along exterior door bottoms during high-smog hours, while keeping unvented combustion rooms and emergency exits unobstructed.',
    whyItHelps:
      'Simple gap reduction slows outdoor smog from creeping under exterior doors without blocking safe egress.',
    costCategory: 'Low Cost',
    relevantMembers,
    limitations: [
      'Never seal a room containing unvented gas/solid-fuel heaters, or in a way that causes carbon monoxide buildup, overheating, or blocks emergency exits.',
    ],
    evidenceSourceId: 'ASHRAE-241',
    severePriority: 3,
  });

  // 3. Filtration and equipment guidance (never assume purchase when constrained; non-ozone only)
  recs.push({
    id: 'ind-filtration-guidance',
    category: 'filtration',
    categoryLabel: 'Filtration & Equipment Guidance',
    whatToDo: assessment.hasAirPurifier
      ? `Run your existing non-ozone-generating True HEPA purifier continuously in the primary sleeping room (${assessment.numberOfRooms} rooms total) and check filter cleanliness.`
      : isBudgetConstrained
        ? 'Focus on zero-cost source control (no incense/smoke, damp mopping) and use filtered public libraries or community clean-air refuges during severe smog rather than purchasing expensive equipment.'
        : 'If budget allows, use a non-ozone-generating True HEPA (H13) purifier or a DIY MERV-13 box-fan filter sized for one sleeping room; avoid ionizers or ozone generators.',
    whyItHelps:
      'Mechanical particle filtration (HEPA or MERV-13) captures airborne PM2.5 without generating harmful indoor ozone.',
    costCategory:
      assessment.hasAirPurifier || isBudgetConstrained ? 'No Cost' : 'Equipment Upgrade',
    relevantMembers,
    limitations: [
      'Mechanical particle filters do not remove gaseous pollutants like CO or CO2; brief safe air exchange is still needed.',
    ],
    evidenceSourceId: 'ASHRAE-241',
    severePriority: 2,
  });

  // 4. Cooking-related pollution reduction
  const isCombustionCooking = assessment.cookingMethod !== 'electric_induction';
  recs.push({
    id: 'ind-cooking-control',
    category: 'cooking',
    categoryLabel: 'Cooking Pollution Reduction',
    whatToDo: isCombustionCooking
      ? `${
          assessment.hasKitchenExhaust
            ? 'Run your kitchen exhaust fan 5 minutes before and 15 minutes after cooking'
            : 'Keep pot lids on, use electric kettles/appliances where available, and reduce high-heat frying'
        }; avoid sealing the kitchen tightly while burning gas or solid fuel.`
      : 'Keep pot lids on during simmering and reduce high-smoke searing or deep frying during severe smog days.',
    whyItHelps:
      'Combustion cooking and high-temperature oil frying produce sharp spikes of indoor NO2 and ultrafine particles.',
    costCategory: 'No Cost',
    relevantMembers,
    limitations: [
      'Recirculating range hoods without an outdoor vent do not remove NO2 or CO; ensure combustion rooms remain safely ventilated.',
    ],
    evidenceSourceId: 'LBNL-COOKING-IAQ',
    severePriority: 2,
  });

  // 5. Cleaning practices
  recs.push({
    id: 'ind-cleaning-damp',
    category: 'cleaning',
    categoryLabel: 'Cleaning Practices',
    whatToDo:
      assessment.cleaningHabit === 'dry_sweep_broom'
        ? 'Switch from dry sweeping or feather dusting to damp mopping and damp microfiber wiping.'
        : 'Continue damp mopping and wipe window sills with a damp cloth to capture settled soot.',
    whyItHelps:
      'Dry brooms kick settled particulate dust back into breathing height, whereas damp cloths trap particles without aerosolizing them.',
    costCategory: 'No Cost',
    relevantMembers,
    limitations: [
      'Damp cleaning removes settled dust on surfaces but does not filter suspended airborne PM2.5.',
    ],
    evidenceSourceId: 'EPA-AQI-GUIDE',
    severePriority: 4,
  });

  // 6. Ventilation decisions
  recs.push({
    id: 'ind-ventilation-timing',
    category: 'ventilation',
    categoryLabel: 'Ventilation Decisions',
    whatToDo:
      outdoorAqi === null
        ? 'Outdoor air quality forecast is currently unavailable; check local air conditions before opening windows for prolonged ventilation, and ventilate briefly if indoor air feels stuffy.'
        : isSevereOutdoor
          ? `Outdoor US AQI is elevated (${outdoorAqi}); keep windows closed during morning/evening peaks and open briefly (10–15 min) only during the cleanest midday window if safe.`
          : `Outdoor US AQI is ${outdoorAqi}; consider brief cross-ventilation during cleaner midday hours to refresh indoor air.`,
    whyItHelps:
      'Checking outdoor conditions before opening windows prevents pulling peak traffic or inversion smog indoors.',
    costCategory: 'No Cost',
    relevantMembers,
    limitations: [
      outdoorAqi === null
        ? 'Outdoor forecast is unavailable; rely on conservative short ventilation cycles.'
        : 'Regional outdoor AQI may not reflect hyperlocal street traffic outside your window.',
    ],
    evidenceSourceId: 'EPA-AQI-GUIDE',
    severePriority: 1,
  });

  // 7. Cleaner-air room preparation
  recs.push({
    id: 'ind-cleaner-room',
    category: 'cleaner_room',
    categoryLabel: 'Cleaner-Air Room Preparation',
    whatToDo:
      'Prepare one interior sleeping room with minimal exterior wall exposure as a cleaner-air room during severe pollution: keep its door closed when practical, run non-ozone filtration if available, and ensure no combustion appliances, overheating, or blocked emergency exits.',
    whyItHelps:
      'Concentrating protection efforts in a single sleeping room is more practical and effective than trying to manage an entire multi-room home.',
    costCategory: 'No Cost',
    relevantMembers,
    limitations: [
      'Never seal a room airtight; maintain safe oxygen/CO2 exchange, comfortable temperature, and clear emergency exit paths at all times.',
    ],
    evidenceSourceId: 'EPA-AQI-GUIDE',
    severePriority: isSevereActive ? 1 : 5,
  });

  if (isSevereActive) {
    return recs.sort((a, b) => a.severePriority - b.severePriority);
  }
  return recs;
}

export interface ChecklistProgress {
  completedCount: number;
  totalCount: number;
  percent: number;
  label: string;
}

export function calculateChecklistCompletion(
  recommendations: IndoorRecommendation[],
  completedIds: string[]
): ChecklistProgress {
  const totalCount = recommendations.length;
  if (totalCount === 0) {
    return {
      completedCount: 0,
      totalCount: 0,
      percent: 0,
      label: '0% Checklist Completion',
    };
  }
  const recIds = new Set(recommendations.map((r) => r.id));
  const completedCount = completedIds.filter((id) => recIds.has(id)).length;
  const percent = Math.round((completedCount / totalCount) * 100);
  return {
    completedCount,
    totalCount,
    percent,
    label: `${percent}% Checklist Completion`,
  };
}
