import { useQuery } from '@tanstack/react-query';
import { CITY_PRESETS } from '@/data/fixtures/cities';
import {
  AirQualityApiError,
  fetchAirQualitySnapshot,
} from '@/services/air-quality/open-meteo-client';
import { useAppState } from '@/app/providers/app-state-context';

export function useAirQuality() {
  const { settings } = useAppState();
  const preset = CITY_PRESETS.find((c) => c.id === settings.selectedCityId) ?? CITY_PRESETS[0];

  const locationName = settings.customLocation?.name ?? preset?.name ?? 'Delhi';
  const region = settings.customLocation?.region ?? preset?.region ?? 'National Capital Territory';
  const country = settings.customLocation?.country ?? preset?.country ?? 'India';
  const timezone = settings.customLocation?.timezone ?? preset?.timezone ?? 'Asia/Kolkata';
  const latitude = settings.customLocation?.latitude ?? preset?.latitude ?? 28.6139;
  const longitude = settings.customLocation?.longitude ?? preset?.longitude ?? 77.209;
  const cityId = settings.customLocation ? 'custom' : (preset?.id ?? 'delhi');

  const query = useQuery({
    queryKey: [
      'air-quality',
      cityId,
      latitude,
      longitude,
      settings.dataMode,
      settings.demoScenario,
    ],
    queryFn: ({ signal }) =>
      fetchAirQualitySnapshot({
        cityId,
        locationName,
        region,
        country,
        timezone,
        latitude,
        longitude,
        dataMode: settings.dataMode,
        demoScenario: settings.demoScenario,
        signal,
      }),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: (failureCount, error) => {
      if (
        error instanceof AirQualityApiError &&
        (error.code === 'malformed' || error.code === 'rate_limit')
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const isStaleScenario =
    settings.dataMode === 'offline-demo' && settings.demoScenario === 'stale_forecast';

  return {
    ...query,
    isStale: query.isStale || isStaleScenario,
  };
}
