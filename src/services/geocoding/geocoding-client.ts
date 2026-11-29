import { z } from 'zod';
import { CITY_PRESETS } from '@/data/fixtures/cities';

const GeocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        country: z.string().optional(),
        admin1: z.string().optional(),
        timezone: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
      })
    )
    .optional(),
});

export interface GeocodedLocation {
  id: string;
  name: string;
  region: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  isBundledPreset?: boolean;
}

export async function searchLocations(
  query: string,
  dataMode: 'auto' | 'offline-demo',
  signal?: AbortSignal
): Promise<GeocodedLocation[]> {
  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  const presetMatches: GeocodedLocation[] = CITY_PRESETS.filter(
    (city) =>
      normalized.length === 0 ||
      city.name.toLowerCase().includes(normalized) ||
      city.region.toLowerCase().includes(normalized) ||
      city.country.toLowerCase().includes(normalized)
  ).map((city) => ({
    id: city.id,
    name: city.name,
    region: city.region,
    country: city.country,
    timezone: city.timezone,
    latitude: city.latitude,
    longitude: city.longitude,
    isBundledPreset: true,
  }));

  if (trimmed.length < 2 || dataMode === 'offline-demo' || !navigator.onLine) {
    return presetMatches;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', trimmed);
    url.searchParams.set('count', '6');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');

    const response = await fetch(url.toString(), { signal: controller.signal });
    if (!response.ok) {
      return presetMatches;
    }

    const json: unknown = await response.json();
    const parsed = GeocodingResponseSchema.safeParse(json);
    if (!parsed.success) {
      return presetMatches;
    }

    const remoteResults: GeocodedLocation[] = (parsed.data.results ?? []).map((item) => ({
      id: `geo-${item.id}`,
      name: item.name,
      region: item.admin1 ?? item.country ?? 'Region',
      country: item.country ?? 'Unknown',
      timezone: item.timezone ?? 'UTC',
      latitude: item.latitude,
      longitude: item.longitude,
    }));

    return remoteResults.length > 0 ? remoteResults : presetMatches;
  } catch {
    return presetMatches;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onParentAbort);
  }
}
