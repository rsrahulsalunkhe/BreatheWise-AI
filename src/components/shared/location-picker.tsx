import { useEffect, useState } from 'react';
import { Globe, LocateFixed, MapPin, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { TactileButton } from '@/components/ui/tactile-button';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { CITY_PRESETS } from '@/data/fixtures/cities';
import { useAppState } from '@/app/providers/app-state-context';
import { useDebounce } from '@/hooks/use-debounce';
import { useConsentGeolocation } from '@/hooks/use-geolocation';
import { searchLocations, type GeocodedLocation } from '@/services/geocoding/geocoding-client';

const QUICK_CITY_IDS = ['delhi', 'mumbai', 'pune', 'nashik', 'lucknow', 'kanpur', 'bengaluru'];

export function LocationPicker({
  activeCityName,
  activeRegion,
  activeCountry,
  activeTimezone,
}: {
  activeCityName: string;
  activeRegion: string;
  activeCountry: string;
  activeTimezone: string;
}) {
  const { settings, updateSettings } = useAppState();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [results, setResults] = useState<GeocodedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const {
    status: geoStatus,
    errorMessage: geoError,
    requestApproximateLocation,
  } = useConsentGeolocation();

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    void searchLocations(trimmed, settings.dataMode, controller.signal)
      .then((items) => {
        setResults(items);
        setSearching(false);
      })
      .catch(() => {
        setSearching(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, settings.dataMode]);

  const handleSelectPreset = (cityId: string) => {
    updateSettings({
      ...settings,
      selectedCityId: cityId,
      customLocation: null,
    });
    setQuery('');
    setResults([]);
  };

  const handleSelectResult = (loc: GeocodedLocation) => {
    if (loc.isBundledPreset) {
      handleSelectPreset(loc.id);
      return;
    }
    updateSettings({
      ...settings,
      customLocation: {
        name: loc.name,
        region: loc.region,
        country: loc.country,
        timezone: loc.timezone,
        latitude: loc.latitude,
        longitude: loc.longitude,
      },
    });
    setQuery('');
    setResults([]);
  };

  const handleUseLocation = () => {
    requestApproximateLocation(({ latitude, longitude }) => {
      updateSettings({
        ...settings,
        customLocation: {
          name: 'Approximate Local Area',
          region: 'Browser Geolocation',
          country: 'Detected Region',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          latitude,
          longitude,
        },
      });
    });
  };

  return (
    <InstrumentCard
      title="Monitoring Location"
      subtitle="Approximate city/region only — no home address required."
      headerAction={
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-lg border bg-background/70 px-2.5 py-1 font-medium text-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {activeCityName}, {activeRegion}, {activeCountry}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border bg-background/70 px-2.5 py-1">
            <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {activeTimezone}
          </span>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="dashboard-city-search" className="sr-only">
              Search city for air quality
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="dashboard-city-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city (e.g. Delhi, Mumbai, Pune, Nashik, Lucknow, Kanpur, Bengaluru)..."
              className="min-h-[44px] pl-9"
              autoComplete="off"
            />
          </div>

          <TactileButton
            type="button"
            variant="outline"
            onClick={handleUseLocation}
            disabled={geoStatus === 'requesting'}
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            <span>{geoStatus === 'requesting' ? 'Detecting...' : 'Use Approximate Location'}</span>
          </TactileButton>
        </div>

        {geoError ? (
          <p role="status" className="text-xs font-medium text-amber-700 dark:text-amber-300">
            {geoError}
          </p>
        ) : null}

        {searching ? (
          <p className="text-xs text-muted-foreground" role="status">
            Searching cities...
          </p>
        ) : null}

        {results.length > 0 ? (
          <ul
            aria-label="City search suggestions"
            className="divide-y rounded-xl border bg-background/95 shadow-md"
          >
            {results.map((loc) => (
              <li key={loc.id}>
                <button
                  type="button"
                  onClick={() => handleSelectResult(loc)}
                  className="flex min-h-[44px] w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <span className="font-medium text-foreground">
                    {loc.name}, {loc.region}, {loc.country}
                  </span>
                  <span className="tabular-nums font-mono text-xs text-muted-foreground">
                    {loc.timezone}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick city presets">
          {CITY_PRESETS.filter((c) => QUICK_CITY_IDS.includes(c.id)).map((city) => {
            const isSelected = !settings.customLocation && settings.selectedCityId === city.id;
            return (
              <TactileButton
                key={city.id}
                type="button"
                size="sm"
                active={isSelected}
                onClick={() => handleSelectPreset(city.id)}
              >
                {city.name}
              </TactileButton>
            );
          })}
        </div>
      </div>
    </InstrumentCard>
  );
}
