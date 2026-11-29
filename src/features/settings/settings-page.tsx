import { useState, type SyntheticEvent } from 'react';
import { MapPin, RotateCcw, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TactileButton } from '@/components/ui/tactile-button';
import { TactileSwitch } from '@/components/ui/tactile-switch';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { CITY_PRESETS } from '@/data/fixtures/cities';
import { useAppState } from '@/app/providers/app-state-context';
import { searchLocations, type GeocodedLocation } from '@/services/geocoding/geocoding-client';
import type { DemoScenarioId } from '@/types/settings';

export default function SettingsPage() {
  const { settings, updateSettings, resetAllData } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodedLocation[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (event: SyntheticEvent) => {
    event.preventDefault();
    setSearching(true);
    const results = await searchLocations(searchQuery, settings.dataMode);
    setSearchResults(results);
    setSearching(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Data Source"
        description="Switch between live keyless Open-Meteo data and Offline Demo Mode, select your city, and configure display preferences."
      />

      <InstrumentCard
        title="City & Air Quality Data Mode"
        subtitle="BreatheWise AI requires zero API keys. Auto mode uses Open-Meteo and falls back seamlessly offline."
      >
        <div className="space-y-5">
          <TactileSwitch
            id="offline-demo-toggle"
            label="Force Offline Demo Mode"
            description="Use deterministic winter smog fixtures with zero external network calls."
            checked={settings.dataMode === 'offline-demo'}
            onCheckedChange={(checked) =>
              updateSettings({ ...settings, dataMode: checked ? 'offline-demo' : 'auto' })
            }
          />

          <div className="space-y-2">
            <Label htmlFor="demo-scenario-select">
              Demo Scenario (Active in Offline Demo Mode)
            </Label>
            <select
              id="demo-scenario-select"
              value={settings.demoScenario}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  dataMode: 'offline-demo',
                  demoScenario: e.target.value as DemoScenarioId,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="favorable">Favorable Air Quality (~18–35 US AQI)</option>
              <option value="moderate">Moderate Urban Pollution (~65–95 US AQI)</option>
              <option value="unhealthy">Unhealthy Air Quality (~160–195 US AQI)</option>
              <option value="severe_winter_smog">Severe Winter Smog (201+ US AQI)</option>
              <option value="stale_forecast">Stale Forecast (4 Hours Old — Unverified)</option>
              <option value="api_unavailable">API Unavailable (Simulated Outage)</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="city-preset">Winter Smog City Preset</Label>
            <select
              id="city-preset"
              value={settings.selectedCityId}
              onChange={(e) =>
                updateSettings({
                  ...settings,
                  selectedCityId: e.target.value,
                  customLocation: null,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              {CITY_PRESETS.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}, {city.country} — {city.winterSmogProfile}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={(e) => void handleSearch(e)} className="space-y-2">
            <Label htmlFor="location-search">Or Search Any City (Open-Meteo Geocoding)</Label>
            <div className="flex gap-2">
              <Input
                id="location-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type a city name (e.g. London, Denver, Seoul)..."
                className="min-h-[44px]"
              />
              <TactileButton type="submit" variant="outline" disabled={searching}>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{searching ? 'Searching...' : 'Search'}</span>
              </TactileButton>
            </div>
          </form>

          {searchResults.length > 0 ? (
            <div className="space-y-2">
              {searchResults.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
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
                    setSearchResults([]);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                    {loc.name}, {loc.country}
                  </span>
                  <span className="tabular-nums font-mono text-xs text-muted-foreground">
                    {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </InstrumentCard>

      <InstrumentCard title="Appearance & Accessibility">
        <div className="space-y-4">
          <TactileSwitch
            id="dark-theme-toggle"
            label="Dark Instrument Theme"
            description="Switch between Light Ceramic and Dark Matte Slate surfaces."
            checked={settings.theme === 'dark'}
            onCheckedChange={(checked) =>
              updateSettings({ ...settings, theme: checked ? 'dark' : 'light' })
            }
          />

          <TactileSwitch
            id="high-contrast-charts"
            label="High-Contrast Chart Palette"
            description="Increases line contrast on 24-hour smog and commute charts."
            checked={settings.highContrastCharts}
            onCheckedChange={(checked) =>
              updateSettings({ ...settings, highContrastCharts: checked })
            }
          />

          <TactileSwitch
            id="reduce-motion-toggle"
            label="Reduce Motion"
            description="Minimizes dial and transition animations."
            checked={settings.reduceMotion}
            onCheckedChange={(checked) => updateSettings({ ...settings, reduceMotion: checked })}
          />

          <div className="space-y-2">
            <Label htmlFor="alert-threshold-select">Smog Advisory Banner Threshold (US AQI)</Label>
            <select
              id="alert-threshold-select"
              value={settings.alertsThresholdAqi}
              onChange={(e) =>
                updateSettings({ ...settings, alertsThresholdAqi: Number(e.target.value) })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value={101}>101+ (Unhealthy for Sensitive Groups)</option>
              <option value={150}>150+ (Unhealthy)</option>
              <option value={201}>201+ (Very Unhealthy)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div>
              <div className="text-sm font-semibold">Reset Local Data</div>
              <div className="text-xs text-muted-foreground">
                Restore default household profile, community pledges, and settings.
              </div>
            </div>
            <TactileButton type="button" variant="destructive" size="sm" onClick={resetAllData}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset All</span>
            </TactileButton>
          </div>
        </div>
      </InstrumentCard>
    </div>
  );
}
