import type {
  AirQualitySnapshot,
  DailyForecastPoint,
  HourlyForecastPoint,
  PollutantMetrics,
} from '@/types/air-quality';
import type { DemoScenarioId } from '@/types/settings';
import { classifyAqi, computeInversionRisk } from '@/domain/air-quality/aqi';

interface CitySmogSeed {
  basePm25: number;
  basePm10: number;
  baseNo2: number;
  baseO3: number;
  baseCoUg: number;
  baseSo2: number;
  baseTempC: number;
  baseWindKmh: number;
}

const DEFAULT_SEED: CitySmogSeed = {
  basePm25: 158,
  basePm10: 242,
  baseNo2: 62,
  baseO3: 34,
  baseCoUg: 1450,
  baseSo2: 18,
  baseTempC: 12,
  baseWindKmh: 4.5,
};

const CITY_SEEDS: Record<string, CitySmogSeed> = {
  delhi: DEFAULT_SEED,
  mumbai: {
    basePm25: 68,
    basePm10: 126,
    baseNo2: 44,
    baseO3: 46,
    baseCoUg: 920,
    baseSo2: 14,
    baseTempC: 24,
    baseWindKmh: 9.2,
  },
  pune: {
    basePm25: 54,
    basePm10: 96,
    baseNo2: 38,
    baseO3: 42,
    baseCoUg: 760,
    baseSo2: 11,
    baseTempC: 20,
    baseWindKmh: 7.4,
  },
  nashik: {
    basePm25: 48,
    basePm10: 88,
    baseNo2: 31,
    baseO3: 40,
    baseCoUg: 680,
    baseSo2: 9,
    baseTempC: 19,
    baseWindKmh: 6.8,
  },
  lucknow: {
    basePm25: 144,
    basePm10: 215,
    baseNo2: 55,
    baseO3: 32,
    baseCoUg: 1320,
    baseSo2: 16,
    baseTempC: 13,
    baseWindKmh: 4.1,
  },
  kanpur: {
    basePm25: 164,
    basePm10: 248,
    baseNo2: 60,
    baseO3: 30,
    baseCoUg: 1490,
    baseSo2: 22,
    baseTempC: 13,
    baseWindKmh: 3.9,
  },
  bengaluru: {
    basePm25: 34,
    basePm10: 66,
    baseNo2: 33,
    baseO3: 44,
    baseCoUg: 620,
    baseSo2: 8,
    baseTempC: 21,
    baseWindKmh: 10.5,
  },
  lahore: {
    basePm25: 188,
    basePm10: 274,
    baseNo2: 68,
    baseO3: 28,
    baseCoUg: 1620,
    baseSo2: 24,
    baseTempC: 11,
    baseWindKmh: 3.6,
  },
  'salt-lake-city': {
    basePm25: 62,
    basePm10: 88,
    baseNo2: 49,
    baseO3: 38,
    baseCoUg: 840,
    baseSo2: 9,
    baseTempC: -1,
    baseWindKmh: 5.1,
  },
};

function getHourInTimezone(date: Date, timezone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      hour12: false,
    }).formatToParts(date);
    const hourPart = parts.find((p) => p.type === 'hour')?.value;
    const parsed = hourPart ? Number.parseInt(hourPart, 10) : Number.NaN;
    if (Number.isFinite(parsed)) {
      return parsed === 24 ? 0 : parsed;
    }
  } catch {
    // Fallback to UTC hour if an invalid IANA timezone is passed
  }
  return date.getUTCHours();
}

function buildHourlyCurve(
  seed: CitySmogSeed,
  referenceDate: Date,
  timezone: string,
  amplitudeScale = 1
): HourlyForecastPoint[] {
  const points: HourlyForecastPoint[] = [];
  const start = new Date(referenceDate);
  start.setMinutes(0, 0, 0);

  for (let offset = 0; offset < 24; offset += 1) {
    const pointDate = new Date(start.getTime() + offset * 3600_000);
    const hour = getHourInTimezone(pointDate, timezone);

    const morningPeak = Math.exp(-Math.pow((hour - 8) / 2.6, 2)) * 0.34 * amplitudeScale;
    const eveningPeak = Math.exp(-Math.pow((hour - 21) / 3.0, 2)) * 0.38 * amplitudeScale;
    const afternoonDispersion =
      Math.exp(-Math.pow((hour - 14.5) / 2.5, 2)) * -0.32 * amplitudeScale;
    const factor = 1 + morningPeak + eveningPeak + afternoonDispersion;

    const pm25 = Math.max(8, Math.round(seed.basePm25 * factor));
    const pm10 = Math.max(14, Math.round(seed.basePm10 * factor));
    const no2 = Math.max(
      10,
      Math.round(seed.baseNo2 * (1 + morningPeak * 0.9 + eveningPeak * 0.7))
    );
    const o3 = Math.max(15, Math.round(seed.baseO3 * (hour >= 11 && hour <= 16 ? 1.25 : 0.85)));
    const co = Number(((seed.baseCoUg * factor) / 1000).toFixed(2));
    const so2 = Math.max(4, Math.round(seed.baseSo2 * factor));
    const windSpeedKmh = Number(
      Math.max(2, seed.baseWindKmh + (hour >= 12 && hour <= 16 ? 4.5 : -1.1)).toFixed(1)
    );
    const boundaryLayerM = Math.round(hour >= 12 && hour <= 16 ? 720 : 185);
    const temperatureC = Number(
      (seed.baseTempC + Math.sin(((hour - 8) / 24) * Math.PI * 2) * 4.5).toFixed(1)
    );
    const aqi = Math.min(500, Math.round(pm25 * 1.48 + no2 * 0.22));

    points.push({
      timestamp: pointDate.toISOString(),
      aqi,
      pm25,
      pm10,
      no2,
      o3,
      co,
      so2,
      temperatureC,
      windSpeedKmh,
      boundaryLayerM,
    });
  }

  return points;
}

function buildMultiDayFixture(seed: CitySmogSeed, referenceDate: Date): DailyForecastPoint[] {
  const days: DailyForecastPoint[] = [];
  const multipliers = [1.0, 0.92, 0.84, 0.96];
  const uncertainties: Array<DailyForecastPoint['uncertainty']> = [
    'low',
    'moderate',
    'moderate',
    'high',
  ];

  for (let i = 0; i < 4; i += 1) {
    const dayDate = new Date(referenceDate.getTime() + i * 86_400_000);
    const mult = multipliers[i] ?? 1;
    const avgPm25 = Math.max(10, Math.round(seed.basePm25 * mult));
    const baseAqi = Math.min(480, Math.round(avgPm25 * 1.48 + seed.baseNo2 * 0.22));
    const dominantPollutant: keyof PollutantMetrics = avgPm25 >= seed.baseNo2 ? 'pm25' : 'no2';

    days.push({
      date: dayDate.toISOString().slice(0, 10),
      minAqi: Math.max(20, Math.round(baseAqi * 0.72)),
      maxAqi: Math.min(500, Math.round(baseAqi * 1.24)),
      avgPm25,
      dominantPollutant,
      uncertainty: uncertainties[i] ?? 'moderate',
    });
  }

  return days;
}

export interface OfflineFixtureLocation {
  cityId: string;
  locationName: string;
  region: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  demoScenario?: DemoScenarioId;
  referenceNow?: Date;
}

const SCENARIO_SEED_OVERRIDES: Partial<Record<DemoScenarioId, CitySmogSeed>> = {
  favorable: {
    basePm25: 14,
    basePm10: 26,
    baseNo2: 14,
    baseO3: 32,
    baseCoUg: 380,
    baseSo2: 5,
    baseTempC: 20,
    baseWindKmh: 14.5,
  },
  moderate: {
    basePm25: 46,
    basePm10: 84,
    baseNo2: 28,
    baseO3: 42,
    baseCoUg: 780,
    baseSo2: 12,
    baseTempC: 18,
    baseWindKmh: 9.0,
  },
  unhealthy: {
    basePm25: 112,
    basePm10: 176,
    baseNo2: 42,
    baseO3: 36,
    baseCoUg: 1140,
    baseSo2: 16,
    baseTempC: 14,
    baseWindKmh: 5.2,
  },
  severe_winter_smog: {
    basePm25: 205,
    basePm10: 295,
    baseNo2: 68,
    baseO3: 30,
    baseCoUg: 1650,
    baseSo2: 22,
    baseTempC: 10,
    baseWindKmh: 3.8,
  },
};

export function getOfflineAirQualityFixture(location: OfflineFixtureLocation): AirQualitySnapshot {
  const scenario = location.demoScenario ?? 'severe_winter_smog';
  const hasExplicitScenarioSeed = Boolean(SCENARIO_SEED_OVERRIDES[scenario]);
  const seed = SCENARIO_SEED_OVERRIDES[scenario] ?? CITY_SEEDS[location.cityId] ?? DEFAULT_SEED;
  const now = location.referenceNow ?? new Date();
  const isStaleScenario = scenario === 'stale_forecast';
  const referenceDate = isStaleScenario ? new Date(now.getTime() - 4 * 3600_000) : now;
  // Keep named demo scenarios bounded (±9% diurnal curve) so current reading always matches its advertised US AQI band
  const amplitudeScale = hasExplicitScenarioSeed ? 0.23 : 1;
  const hourly = buildHourlyCurve(seed, referenceDate, location.timezone, amplitudeScale);
  const multiDay = buildMultiDayFixture(seed, referenceDate);
  const current = hourly[0];

  const aqi = current?.aqi ?? 210;
  const pm25 = current?.pm25 ?? seed.basePm25;
  const pm10 = current?.pm10 ?? seed.basePm10;
  const no2 = current?.no2 ?? seed.baseNo2;
  const o3 = current?.o3 ?? seed.baseO3;
  const co = current?.co ?? Number((seed.baseCoUg / 1000).toFixed(2));
  const so2 = current?.so2 ?? seed.baseSo2;
  const wind = current?.windSpeedKmh ?? seed.baseWindKmh;
  const boundaryLayer = current?.boundaryLayerM ?? 200;

  return {
    locationName: location.locationName,
    region: location.region,
    country: location.country,
    timezone: location.timezone,
    latitude: location.latitude,
    longitude: location.longitude,
    aqi,
    category: classifyAqi(aqi),
    dominantPollutant: pm25 >= no2 ? 'pm25' : 'no2',
    pollutants: {
      pm25,
      pm10,
      no2,
      o3,
      co,
      so2,
    },
    missingPollutants: [],
    hourly,
    multiDay,
    forecastTime: current?.timestamp ?? referenceDate.toISOString(),
    updatedAt: referenceDate.toISOString(),
    source: 'offline-fixture',
    dataModeState: 'demo-scenario',
    inversionRisk: computeInversionRisk(wind, boundaryLayer, pm25),
  };
}
