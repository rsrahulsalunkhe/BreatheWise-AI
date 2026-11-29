import { estimateIndoorPm25 } from '@/domain/exposure/exposure-calculator';
import type { AirQualitySnapshot, HourlyForecastPoint } from '@/types/air-quality';
import type { CommuteMode, FamilyProfile } from '@/types/family';
import type {
  ApplicableHouseholdGroup,
  OptimizedRoutinePlan,
  RecommendationDecision,
  RoutineActivity,
  ScheduledActivityRecommendation,
} from '@/types/routine';

const INTENSITY_BREATHING_M3_PER_HOUR: Record<RoutineActivity['intensity'], number> = {
  light: 0.55,
  moderate: 0.9,
  vigorous: 1.45,
};

export function formatMinuteOfDay(minute: number): string {
  const normalized = ((Math.round(minute) % 1440) + 1440) % 1440;
  const hrs = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function parseTimeToMinute(hhmm: string): number {
  const parts = hhmm.split(':');
  const hrs = Number(parts[0] ?? 8);
  const mins = Number(parts[1] ?? 0);
  if (Number.isNaN(hrs) || Number.isNaN(mins)) return 480;
  return Math.max(0, Math.min(1439, hrs * 60 + mins));
}

function expandInterval(start: number, duration: number): Array<[number, number]> {
  const s = ((start % 1440) + 1440) % 1440;
  const e = s + Math.max(1, duration);
  if (e <= 1440) {
    return [[s, e]];
  }
  return [
    [s, 1440],
    [0, e - 1440],
  ];
}

export function intervalsOverlap(
  aStart: number,
  aDuration: number,
  bStart: number,
  bDuration: number
): boolean {
  const aSegs = expandInterval(aStart, aDuration);
  const bSegs = expandInterval(bStart, bDuration);
  for (const [a0, a1] of aSegs) {
    for (const [b0, b1] of bSegs) {
      if (a0 < b1 && b0 < a1) {
        return true;
      }
    }
  }
  return false;
}

function groupsConflict(a: ApplicableHouseholdGroup, b: ApplicableHouseholdGroup): boolean {
  return a === 'household' || b === 'household' || a === b;
}

function getSafeAqiThreshold(
  member: ApplicableHouseholdGroup,
  intensity: RoutineActivity['intensity'],
  profile: FamilyProfile
): number {
  const isSensitiveGroup =
    member === 'children_teens' ||
    member === 'elderly' ||
    profile.higherSensitivityPreference !== 'none' ||
    (member === 'household' &&
      (profile.composition.childrenAndTeens > 0 || profile.composition.elderlyMembers > 0));

  if (isSensitiveGroup) {
    return intensity === 'vigorous' ? 50 : 100;
  }
  return intensity === 'vigorous' ? 100 : 150;
}

function suggestSaferTransport(current: CommuteMode | 'none', aqi: number): CommuteMode | 'none' {
  if (current === 'none') return 'none';
  if (aqi >= 151 && (current === 'bicycle' || current === 'walk' || current === 'motorcycle')) {
    return 'metro_rail';
  }
  if (aqi >= 151 && (current === 'car_petrol' || current === 'bus_diesel')) {
    return 'metro_rail';
  }
  return current;
}

interface PlacedSlot {
  startMinute: number;
  durationMinutes: number;
  member: ApplicableHouseholdGroup;
}

export function optimizeDailyRoutine(
  activities: RoutineActivity[],
  hourly: HourlyForecastPoint[],
  profile: FamilyProfile,
  currentSnapshot: Pick<AirQualitySnapshot, 'aqi' | 'pollutants'>,
  previousDecisions?: Record<string, RecommendationDecision>
): OptimizedRoutinePlan {
  const hasQuantitativeForecast = hourly.length > 0;
  const hourMap = new Map<number, HourlyForecastPoint>();
  for (const point of hourly) {
    const h = new Date(point.timestamp).getHours();
    if (!hourMap.has(h)) {
      hourMap.set(h, point);
    }
  }

  const getHourPoint = (minute: number): HourlyForecastPoint | null => {
    if (!hasQuantitativeForecast) return null;
    const hour = Math.floor((((minute % 1440) + 1440) % 1440) / 60);
    return hourMap.get(hour) ?? hourly[0] ?? null;
  };

  const occupied: PlacedSlot[] = [];
  // First reserve all fixed activities so flexible ones avoid overlapping them
  for (const act of activities) {
    if (act.flexibility === 'fixed') {
      occupied.push({
        startMinute: act.startMinute,
        durationMinutes: act.durationMinutes,
        member: act.applicableMember,
      });
    }
  }

  const resultsById = new Map<string, ScheduledActivityRecommendation>();

  // Process fixed activities first, then flexible
  const orderedForScheduling = [
    ...activities.filter((a) => a.flexibility === 'fixed'),
    ...activities.filter((a) => a.flexibility === 'flexible'),
  ];

  for (const act of orderedForScheduling) {
    const origPoint = getHourPoint(act.startMinute);
    const origAqi = origPoint
      ? origPoint.aqi
      : hasQuantitativeForecast
        ? null
        : currentSnapshot.aqi;
    const safeThreshold = getSafeAqiThreshold(act.applicableMember, act.intensity, profile);

    let suggestedStartMinute = act.startMinute;
    let suggestedAqi = origAqi;

    if (act.flexibility === 'flexible' && hasQuantitativeForecast) {
      const candidateStarts: number[] = [];
      // Evaluate 30-min slots across daytime (06:00 - 21:30) plus original start
      candidateStarts.push(act.startMinute);
      for (let m = 360; m <= 1290; m += 30) {
        if (m !== act.startMinute) {
          candidateStarts.push(m);
        }
      }

      let bestStart = act.startMinute;
      let bestAqi = origAqi ?? 999;

      for (const candidate of candidateStarts) {
        const overlaps = occupied.some(
          (slot) =>
            groupsConflict(slot.member, act.applicableMember) &&
            intervalsOverlap(candidate, act.durationMinutes, slot.startMinute, slot.durationMinutes)
        );
        if (overlaps) continue;

        const pt = getHourPoint(candidate);
        const candidateAqi = pt?.aqi ?? 999;
        // Prefer lower AQI; for window ventilation also prefer AQI < 120
        if (candidateAqi < bestAqi - 5) {
          bestAqi = candidateAqi;
          bestStart = candidate;
        }
      }

      suggestedStartMinute = bestStart;
      suggestedAqi = bestAqi;
      occupied.push({
        startMinute: suggestedStartMinute,
        durationMinutes: act.durationMinutes,
        member: act.applicableMember,
      });
    }

    const effectiveAqi = suggestedAqi ?? currentSnapshot.aqi;
    const isHazardous = effectiveAqi >= 301;
    const isUnhealthy = effectiveAqi >= 151;
    const exceedsThreshold = effectiveAqi > safeThreshold;

    let suggestedEnvironment = act.environment;
    if (act.environment === 'outdoor' && act.flexibility === 'flexible' && exceedsThreshold) {
      suggestedEnvironment = 'indoor';
    }

    const suggestedTransportMode = suggestSaferTransport(act.transportMode, effectiveAqi);
    const wasTimeChanged = suggestedStartMinute !== act.startMinute;
    const wasEnvironmentChanged = suggestedEnvironment !== act.environment;
    const wasTransportChanged = suggestedTransportMode !== act.transportMode;

    let precautionLevel: ScheduledActivityRecommendation['precautionLevel'] = 'standard';
    if (isHazardous || (isUnhealthy && act.environment === 'outdoor')) {
      precautionLevel = 'strict';
    } else if (exceedsThreshold) {
      precautionLevel = 'elevated';
    }

    let priority: ScheduledActivityRecommendation['priority'] = 'low';
    if (precautionLevel === 'strict') priority = 'high';
    else if (precautionLevel === 'elevated' || wasTimeChanged || wasEnvironmentChanged) {
      priority = 'medium';
    }

    let precautionNote = 'Standard low-emission habits apply.';
    if (isHazardous) {
      precautionNote =
        'Hazardous US AQI (301+): Avoid all non-essential outdoor exposure; use fitted N95/FFP2 if unavoidable.';
    } else if (act.type === 'cooking' && profile.home.cookingFuel !== 'electric_induction') {
      precautionNote =
        'Run vented kitchen exhaust 5 min before & 15 min after cooking; keep lids on pots.';
    } else if (act.type === 'window_ventilation' && exceedsThreshold) {
      precautionNote =
        'Keep exterior windows closed during high pollution; ventilate only 10–15 min if air feels stale during the afternoon dip.';
    } else if (act.flexibility === 'fixed' && exceedsThreshold) {
      precautionNote =
        'Fixed commitment during elevated AQI: wear a fitted N95/FFP2 mask outdoors and keep vehicle cabin air on recirculate.';
    } else if (wasEnvironmentChanged) {
      precautionNote =
        'Even the lowest-AQI window exceeds safe thresholds; shifted to an indoor alternative.';
    }

    const reasons: string[] = [];
    if (wasTimeChanged && origAqi !== null && suggestedAqi !== null) {
      reasons.push(
        `Moved from ${formatMinuteOfDay(act.startMinute)} (~${origAqi} US AQI) to ${formatMinuteOfDay(suggestedStartMinute)} (~${suggestedAqi} US AQI) to reduce exposure without overlapping other commitments.`
      );
    }
    if (wasEnvironmentChanged) {
      reasons.push(
        `Switched from outdoor to indoor because ${effectiveAqi} US AQI exceeds the ${safeThreshold} US AQI threshold for this group.`
      );
    }
    if (wasTransportChanged) {
      reasons.push(
        `Suggested ${suggestedTransportMode.replace('_', ' ')} instead of ${act.transportMode.replace('_', ' ')} to protect respiratory safety and cut tailpipe emissions.`
      );
    }
    if (reasons.length === 0) {
      reasons.push(
        act.flexibility === 'fixed'
          ? 'Fixed commitment preserved; protective precautions added for current AQI.'
          : hasQuantitativeForecast
            ? 'Current scheduled slot is already optimal among non-overlapping windows.'
            : 'Hourly forecast unavailable; kept schedule with conservative precautions.'
      );
    }

    const unhealthyWarning =
      exceedsThreshold && (suggestedEnvironment === 'outdoor' || isUnhealthy)
        ? `Caution: ${effectiveAqi} US AQI is not safe for prolonged outdoor exertion${
            wasTimeChanged ? ' even in this comparatively lower window' : ''
          }.`
        : null;

    resultsById.set(act.id, {
      activityId: act.id,
      original: act,
      suggestedStartMinute,
      suggestedEnvironment,
      suggestedTransportMode,
      originalHourAqi: origAqi,
      suggestedHourAqi: suggestedAqi,
      wasTimeChanged,
      wasEnvironmentChanged,
      wasTransportChanged,
      priority,
      precautionLevel,
      precautionNote,
      changeReason: reasons.join(' '),
      unhealthyWarning,
      decision: previousDecisions?.[act.id] ?? 'pending',
    });
  }

  // Preserve original display order
  const items = activities
    .map((a) => resultsById.get(a.id))
    .filter((item): item is ScheduledActivityRecommendation => item !== undefined);

  // Exposure proxy comparison using domain estimateIndoorPm25
  let originalExposureProxyUg: number | null = null;
  let optimizedExposureProxyUg: number | null = null;
  let exposureProxyDeltaPercent: number | null = null;

  if (hasQuantitativeForecast) {
    let origTotal = 0;
    let optTotal = 0;

    for (const item of items) {
      const hours = item.original.durationMinutes / 60;
      const rate = INTENSITY_BREATHING_M3_PER_HOUR[item.original.intensity];
      const origPt = getHourPoint(item.original.startMinute);
      const optPt = getHourPoint(item.suggestedStartMinute);

      const origOutdoorPm = origPt?.pm25 ?? currentSnapshot.pollutants.pm25 ?? 25;
      const optOutdoorPm = optPt?.pm25 ?? currentSnapshot.pollutants.pm25 ?? 25;

      const origConc =
        item.original.environment === 'indoor'
          ? estimateIndoorPm25(origOutdoorPm, profile.home)
          : origOutdoorPm;

      const effectiveOptEnv =
        item.decision === 'rejected' ? item.original.environment : item.suggestedEnvironment;
      const optConc =
        effectiveOptEnv === 'indoor'
          ? estimateIndoorPm25(optOutdoorPm, profile.home)
          : optOutdoorPm;

      origTotal += origConc * hours * rate;
      optTotal += optConc * hours * rate;
    }

    originalExposureProxyUg = Math.round(origTotal);
    optimizedExposureProxyUg = Math.round(optTotal);
    exposureProxyDeltaPercent =
      originalExposureProxyUg > 0
        ? Math.max(
            0,
            Math.round(
              ((originalExposureProxyUg - optimizedExposureProxyUg) / originalExposureProxyUg) * 100
            )
          )
        : 0;
  }

  const changedCount = items.filter(
    (i) => i.wasTimeChanged || i.wasEnvironmentChanged || i.wasTransportChanged
  ).length;

  return {
    items,
    comparison: {
      hasQuantitativeForecast,
      originalExposureProxyUg,
      optimizedExposureProxyUg,
      exposureProxyDeltaPercent,
      qualitativeSummary: hasQuantitativeForecast
        ? `${changedCount} of ${items.length} activities adjusted to lower-pollution windows or indoor alternatives.`
        : `Hourly forecast is unavailable; ${items.length} activities evaluated qualitatively using current US AQI (${currentSnapshot.aqi}).`,
      disclaimer:
        'Modeled PM2.5 exposure proxy based on regional forecast estimates; this does not guarantee a specific reduction in health risk.',
    },
  };
}
