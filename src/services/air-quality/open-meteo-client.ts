import { z } from 'zod';
import type {
  AirQualitySnapshot,
  DailyForecastPoint,
  HourlyForecastPoint,
  PollutantMetrics,
} from '@/types/air-quality';
import type { DemoScenarioId } from '@/types/settings';
import { classifyAqi, computeInversionRisk } from '@/domain/air-quality/aqi';
import { getOfflineAirQualityFixture } from '@/data/fixtures/air-quality-fixtures';

export type AirQualityErrorCode = 'network' | 'rate_limit' | 'malformed' | 'timeout' | 'http_error';

export class AirQualityApiError extends Error {
  public readonly code: AirQualityErrorCode;

  public constructor(code: AirQualityErrorCode, message: string) {
    super(message);
    this.name = 'AirQualityApiError';
    this.code = code;
  }
}

export const OpenMeteoAirQualityResponseSchema = z.object({
  timezone: z.string().optional(),
  current: z.object({
    time: z.string().optional(),
    us_aqi: z.number().nullable().optional(),
    pm2_5: z.number().nullable().optional(),
    pm10: z.number().nullable().optional(),
    carbon_monoxide: z.number().nullable().optional(),
    nitrogen_dioxide: z.number().nullable().optional(),
    sulphur_dioxide: z.number().nullable().optional(),
    ozone: z.number().nullable().optional(),
  }),
  hourly: z.object({
    time: z.array(z.string()).min(1),
    us_aqi: z.array(z.number().nullable()),
    pm2_5: z.array(z.number().nullable()),
    pm10: z.array(z.number().nullable()),
    carbon_monoxide: z.array(z.number().nullable()).optional(),
    nitrogen_dioxide: z.array(z.number().nullable()),
    sulphur_dioxide: z.array(z.number().nullable()).optional(),
    ozone: z.array(z.number().nullable()).optional(),
  }),
});

export const OpenMeteoWeatherResponseSchema = z.object({
  hourly: z.object({
    time: z.array(z.string()).min(1),
    temperature_2m: z.array(z.number().nullable()),
    wind_speed_10m: z.array(z.number().nullable()),
    boundary_layer_height: z.array(z.number().nullable()).optional(),
  }),
});

export interface FetchAirQualityParams {
  cityId: string;
  locationName: string;
  region: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  dataMode: 'auto' | 'offline-demo';
  demoScenario?: DemoScenarioId;
  referenceNow?: Date;
  signal?: AbortSignal;
}

function buildMultiDayFromHourly(hourlyAll: HourlyForecastPoint[]): DailyForecastPoint[] {
  const byDate = new Map<string, HourlyForecastPoint[]>();
  for (const point of hourlyAll) {
    const dayKey = point.timestamp.slice(0, 10);
    const existing = byDate.get(dayKey);
    if (existing) {
      existing.push(point);
    } else {
      byDate.set(dayKey, [point]);
    }
  }

  const days: DailyForecastPoint[] = [];
  let idx = 0;
  for (const [date, points] of byDate.entries()) {
    if (idx >= 4) break;
    const aqis = points.map((p) => p.aqi);
    const avgPm25 = Math.round(points.reduce((s, p) => s + p.pm25, 0) / Math.max(points.length, 1));
    const avgNo2 = Math.round(points.reduce((s, p) => s + p.no2, 0) / Math.max(points.length, 1));
    const uncertainty: DailyForecastPoint['uncertainty'] =
      idx === 0 ? 'low' : idx <= 2 ? 'moderate' : 'high';

    days.push({
      date,
      minAqi: Math.min(...aqis),
      maxAqi: Math.max(...aqis),
      avgPm25,
      dominantPollutant: avgPm25 >= avgNo2 ? 'pm25' : 'no2',
      uncertainty,
    });
    idx += 1;
  }

  return days;
}

export async function fetchAirQualitySnapshot(
  params: FetchAirQualityParams
): Promise<AirQualitySnapshot> {
  if (params.dataMode === 'offline-demo') {
    if (params.demoScenario === 'api_unavailable') {
      throw new AirQualityApiError(
        'network',
        'Demo Scenario: Simulated API unavailable state (current conditions cannot be verified).'
      );
    }
    return getOfflineAirQualityFixture({
      cityId: params.cityId,
      locationName: params.locationName,
      region: params.region,
      country: params.country,
      timezone: params.timezone,
      latitude: params.latitude,
      longitude: params.longitude,
      ...(params.demoScenario ? { demoScenario: params.demoScenario } : {}),
      ...(params.referenceNow ? { referenceNow: params.referenceNow } : {}),
    });
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new AirQualityApiError('network', 'Browser is offline.');
  }

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', String(params.latitude));
  aqUrl.searchParams.set('longitude', String(params.longitude));
  aqUrl.searchParams.set(
    'current',
    'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set(
    'hourly',
    'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set('forecast_days', '4');
  aqUrl.searchParams.set('timezone', 'auto');

  const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
  weatherUrl.searchParams.set('latitude', String(params.latitude));
  weatherUrl.searchParams.set('longitude', String(params.longitude));
  weatherUrl.searchParams.set('hourly', 'temperature_2m,wind_speed_10m,boundary_layer_height');
  weatherUrl.searchParams.set('forecast_days', '4');
  weatherUrl.searchParams.set('timezone', 'auto');

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  const onParentAbort = () => controller.abort();
  params.signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const [aqResponse, weatherResponse] = await Promise.all([
      fetch(aqUrl.toString(), { signal: controller.signal }),
      fetch(weatherUrl.toString(), { signal: controller.signal }),
    ]);

    if (aqResponse.status === 429 || weatherResponse.status === 429) {
      throw new AirQualityApiError(
        'rate_limit',
        'Open-Meteo rate limit reached. Please retry shortly or switch to Demo Scenario.'
      );
    }

    if (!aqResponse.ok || !weatherResponse.ok) {
      throw new AirQualityApiError(
        'http_error',
        `Open-Meteo returned HTTP ${aqResponse.status} / ${weatherResponse.status}.`
      );
    }

    let aqJson: unknown;
    let weatherJson: unknown;
    try {
      aqJson = await aqResponse.json();
      weatherJson = await weatherResponse.json();
    } catch {
      throw new AirQualityApiError('malformed', 'Received invalid JSON from Open-Meteo.');
    }

    const aqParsedResult = OpenMeteoAirQualityResponseSchema.safeParse(aqJson);
    const weatherParsedResult = OpenMeteoWeatherResponseSchema.safeParse(weatherJson);
    if (!aqParsedResult.success || !weatherParsedResult.success) {
      throw new AirQualityApiError(
        'malformed',
        'Open-Meteo response did not match the expected air quality schema.'
      );
    }

    const aqParsed = aqParsedResult.data;
    const weatherParsed = weatherParsedResult.data;

    const hourlyAll: HourlyForecastPoint[] = aqParsed.hourly.time.map((timestamp, idx) => ({
      timestamp,
      aqi: Math.round(aqParsed.hourly.us_aqi[idx] ?? 0),
      pm25: Math.round(aqParsed.hourly.pm2_5[idx] ?? 0),
      pm10: Math.round(aqParsed.hourly.pm10[idx] ?? 0),
      no2: Math.round(aqParsed.hourly.nitrogen_dioxide[idx] ?? 0),
      o3: Math.round(aqParsed.hourly.ozone?.[idx] ?? 0),
      co: Number(((aqParsed.hourly.carbon_monoxide?.[idx] ?? 0) / 1000).toFixed(2)),
      so2: Math.round(aqParsed.hourly.sulphur_dioxide?.[idx] ?? 0),
      temperatureC: Number((weatherParsed.hourly.temperature_2m[idx] ?? 15).toFixed(1)),
      windSpeedKmh: Number((weatherParsed.hourly.wind_speed_10m[idx] ?? 6).toFixed(1)),
      boundaryLayerM: Math.round(weatherParsed.hourly.boundary_layer_height?.[idx] ?? 350),
    }));

    const pm25 = aqParsed.current.pm2_5 != null ? Math.round(aqParsed.current.pm2_5) : null;
    const pm10 = aqParsed.current.pm10 != null ? Math.round(aqParsed.current.pm10) : null;
    const no2 =
      aqParsed.current.nitrogen_dioxide != null
        ? Math.round(aqParsed.current.nitrogen_dioxide)
        : null;
    const o3 = aqParsed.current.ozone != null ? Math.round(aqParsed.current.ozone) : null;
    const co =
      aqParsed.current.carbon_monoxide != null
        ? Number((aqParsed.current.carbon_monoxide / 1000).toFixed(2))
        : null;
    const so2 =
      aqParsed.current.sulphur_dioxide != null
        ? Math.round(aqParsed.current.sulphur_dioxide)
        : null;

    const pollutants: PollutantMetrics = { pm25, pm10, no2, o3, co, so2 };
    const missingPollutants = (Object.keys(pollutants) as Array<keyof PollutantMetrics>).filter(
      (key) => pollutants[key] === null
    );

    const aqiRaw = aqParsed.current.us_aqi ?? hourlyAll[0]?.aqi ?? null;
    if (aqiRaw === null) {
      throw new AirQualityApiError('malformed', 'Missing US AQI value in Open-Meteo response.');
    }
    const aqi = Math.round(aqiRaw);

    const currentWind = hourlyAll[0]?.windSpeedKmh ?? 6;
    const currentBoundary = hourlyAll[0]?.boundaryLayerM ?? 350;
    const pm25ForInversion = pm25 ?? hourlyAll[0]?.pm25 ?? 0;

    return {
      locationName: params.locationName,
      region: params.region,
      country: params.country,
      timezone: aqParsed.timezone ?? params.timezone,
      latitude: params.latitude,
      longitude: params.longitude,
      aqi,
      category: classifyAqi(aqi),
      dominantPollutant: (pm25 ?? 0) >= (no2 ?? 0) ? 'pm25' : 'no2',
      pollutants,
      missingPollutants,
      hourly: hourlyAll.slice(0, 24),
      multiDay: buildMultiDayFromHourly(hourlyAll),
      forecastTime: aqParsed.current.time ?? hourlyAll[0]?.timestamp ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      source: 'live-open-meteo',
      dataModeState: 'live-model',
      inversionRisk: computeInversionRisk(currentWind, currentBoundary, pm25ForInversion),
    };
  } catch (error) {
    if (error instanceof AirQualityApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AirQualityApiError('timeout', 'Open-Meteo request timed out or was cancelled.');
    }
    throw new AirQualityApiError('network', 'Unable to reach Open-Meteo Air Quality API.');
  } finally {
    window.clearTimeout(timeoutId);
    params.signal?.removeEventListener('abort', onParentAbort);
  }
}
