import type { AqiCategory, HourlyForecastPoint, InversionRisk } from '@/types/air-quality';

export interface AqiMetadata {
  category: AqiCategory;
  label: string;
  rangeLabel: string;
  badgeClass: string;
  barColor: string;
  summary: string;
}

const AQI_META_MAP: Record<AqiCategory, AqiMetadata> = {
  good: {
    category: 'good',
    label: 'Good',
    rangeLabel: '0–50',
    badgeClass:
      'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800',
    barColor: '#15803d',
    summary: 'Clean air. Safe for outdoor activity and natural cross-ventilation.',
  },
  moderate: {
    category: 'moderate',
    label: 'Moderate',
    rangeLabel: '51–100',
    badgeClass:
      'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800',
    barColor: '#b45309',
    summary:
      'Acceptable for most; high-risk individuals should monitor symptoms during vigorous exercise.',
  },
  sensitive: {
    category: 'sensitive',
    label: 'Unhealthy for Sensitive Groups',
    rangeLabel: '101–150',
    badgeClass:
      'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-800',
    barColor: '#c2410c',
    summary:
      'Children, older adults, and people with asthma should shorten prolonged outdoor exertion.',
  },
  unhealthy: {
    category: 'unhealthy',
    label: 'Unhealthy',
    rangeLabel: '151–200',
    badgeClass:
      'bg-red-100 text-red-900 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800',
    barColor: '#b91c1c',
    summary:
      'Keep windows closed, run HEPA filtration, and wear N95/FFP2 masks for essential outdoor trips.',
  },
  very_unhealthy: {
    category: 'very_unhealthy',
    label: 'Very Unhealthy',
    rangeLabel: '201–300',
    badgeClass:
      'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950 dark:text-purple-200 dark:border-purple-800',
    barColor: '#7e22ce',
    summary:
      'Health alert: shift all exercise indoors, seal drafts, and avoid non-essential travel.',
  },
  hazardous: {
    category: 'hazardous',
    label: 'Hazardous',
    rangeLabel: '301+',
    badgeClass:
      'bg-rose-100 text-rose-950 border-rose-400 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800',
    barColor: '#881337',
    summary:
      'Emergency smog conditions. Remain indoors in filtered rooms; use clean-air refuges if needed.',
  },
};

export function classifyAqi(aqi: number): AqiCategory {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 150) return 'sensitive';
  if (aqi <= 200) return 'unhealthy';
  if (aqi <= 300) return 'very_unhealthy';
  return 'hazardous';
}

export function getAqiMeta(category: AqiCategory): AqiMetadata {
  return AQI_META_MAP[category];
}

export function computeInversionRisk(
  windSpeedKmh: number,
  boundaryLayerM: number,
  pm25: number
): InversionRisk {
  if (boundaryLayerM <= 220 && windSpeedKmh <= 6 && pm25 >= 120) {
    return 'severe';
  }
  if (boundaryLayerM <= 320 && windSpeedKmh <= 8 && pm25 >= 65) {
    return 'high';
  }
  if (boundaryLayerM <= 480 || windSpeedKmh <= 10) {
    return 'moderate';
  }
  return 'low';
}

export interface DispersionWindow {
  startTimestamp: string;
  endTimestamp: string;
  averageAqi: number;
  averagePm25: number;
  peakReductionPercent: number;
}

export function findLowestExposureWindow(hourly: HourlyForecastPoint[]): DispersionWindow | null {
  if (hourly.length < 3) {
    return null;
  }

  let bestStartIndex = 0;
  let bestAvgAqi = Number.POSITIVE_INFINITY;
  let maxAqi = 0;

  for (const point of hourly) {
    if (point.aqi > maxAqi) {
      maxAqi = point.aqi;
    }
  }

  for (let i = 0; i <= hourly.length - 3; i += 1) {
    const p0 = hourly[i];
    const p1 = hourly[i + 1];
    const p2 = hourly[i + 2];
    if (!p0 || !p1 || !p2) continue;

    const avg = (p0.aqi + p1.aqi + p2.aqi) / 3;
    if (avg < bestAvgAqi) {
      bestAvgAqi = avg;
      bestStartIndex = i;
    }
  }

  const start = hourly[bestStartIndex];
  const end = hourly[bestStartIndex + 2];
  if (!start || !end) return null;

  const avgPm25 =
    ((hourly[bestStartIndex]?.pm25 ?? 0) +
      (hourly[bestStartIndex + 1]?.pm25 ?? 0) +
      (hourly[bestStartIndex + 2]?.pm25 ?? 0)) /
    3;

  const peakReductionPercent =
    maxAqi > 0 ? Math.max(0, Math.round(((maxAqi - bestAvgAqi) / maxAqi) * 100)) : 0;

  return {
    startTimestamp: start.timestamp,
    endTimestamp: end.timestamp,
    averageAqi: Math.round(bestAvgAqi),
    averagePm25: Math.round(avgPm25),
    peakReductionPercent,
  };
}

export interface ActivityWindowRecommendation {
  id: string;
  label: string;
  timeRange: string;
  averageAqi: number;
  suitability: 'recommended' | 'caution' | 'avoid';
  uncertainty: 'low' | 'moderate' | 'high';
  guidance: string;
}

export function getRecommendedActivityWindows(
  hourly: HourlyForecastPoint[]
): ActivityWindowRecommendation[] {
  if (hourly.length === 0) {
    return [];
  }

  const slices = [
    { id: 'win-1', label: 'Next 4 Hours', points: hourly.slice(0, 4), uncertainty: 'low' as const },
    {
      id: 'win-2',
      label: 'Midday / Afternoon Window',
      points: hourly.slice(4, 10),
      uncertainty: 'moderate' as const,
    },
    {
      id: 'win-3',
      label: 'Overnight / Early Morning',
      points: hourly.slice(10, 18),
      uncertainty: 'high' as const,
    },
  ].filter((s) => s.points.length > 0);

  return slices.map((slice) => {
    const avgAqi = Math.round(
      slice.points.reduce((sum, p) => sum + p.aqi, 0) / slice.points.length
    );
    const first = slice.points[0];
    const last = slice.points[slice.points.length - 1];
    const startHour = first
      ? new Date(first.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';
    const endHour = last
      ? new Date(last.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    let suitability: ActivityWindowRecommendation['suitability'] = 'recommended';
    let guidance = 'Suitable for brief outdoor errands and natural ventilation.';
    if (avgAqi > 150) {
      suitability = 'avoid';
      guidance = 'Keep exertion indoors; wear a fitted N95/FFP2 respirator for essential trips.';
    } else if (avgAqi > 100) {
      suitability = 'caution';
      guidance = 'Sensitive groups should shorten outdoor time and avoid vigorous exercise.';
    }

    return {
      id: slice.id,
      label: slice.label,
      timeRange: `${startHour} – ${endHour}`,
      averageAqi: avgAqi,
      suitability,
      uncertainty: slice.uncertainty,
      guidance,
    };
  });
}
