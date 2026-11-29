import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Bookmark, RotateCcw } from 'lucide-react';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TactileButton } from '@/components/ui/tactile-button';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { ImpactCard } from '@/components/shared/impact-card';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/state-views';
import { EMISSION_FACTORS } from '@/data/knowledge-base/emission-factors';
import {
  evaluateCommuteImpact,
  type CommuteImpactInput,
  type ForecastWindowOption,
} from '@/domain/emissions/emissions-calculator';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useAppState } from '@/app/providers/app-state-context';
import {
  CommuteModeSchema,
  loadValidatedStorage,
  saveValidatedStorage,
} from '@/services/storage/local-storage';
import { ImpactSourcesDialog } from '@/features/impact-simulator/impact-sources-dialog';
import type { CommuteMode } from '@/types/family';
import { cn } from '@/lib/utils';

const SCENARIOS_STORAGE_KEY = 'breathewise.saved_commute_scenarios.v1';

const SavedScenarioSchema = z.object({
  id: z.string(),
  name: z.string(),
  input: z.object({
    oneWayDistanceKm: z.number(),
    tripsPerDay: z.number(),
    workingDaysPerWeek: z.number(),
    currentMode: CommuteModeSchema,
    alternativeMode: CommuteModeSchema,
    currentOccupancy: z.number(),
    alternativeOccupancy: z.number(),
    currentOutdoorMinutesPerTrip: z.number(),
    alternativeOutdoorMinutesPerTrip: z.number(),
    forecastWindow: z.enum(['morning_peak', 'midday_dispersion', 'evening_peak']),
    optionalWeeklyCostDelta: z.number().nullable(),
  }),
});

type SavedScenario = z.infer<typeof SavedScenarioSchema>;

const ALL_MODES = Object.keys(EMISSION_FACTORS) as CommuteMode[];

export default function ImpactSimulatorPage() {
  const { profile, settings } = useAppState();
  const { data: snapshot, isLoading, isError, refetch } = useAirQuality();

  const defaultInput: CommuteImpactInput = useMemo(
    () => ({
      oneWayDistanceKm: profile.commute.oneWayDistanceKm,
      tripsPerDay: 2,
      workingDaysPerWeek: profile.commute.daysPerWeek,
      currentMode: profile.commute.primaryMode,
      alternativeMode: 'metro_rail',
      currentOccupancy: 1,
      alternativeOccupancy: 2,
      currentOutdoorMinutesPerTrip: 15,
      alternativeOutdoorMinutesPerTrip: 12,
      forecastWindow: 'morning_peak',
      optionalWeeklyCostDelta: null,
    }),
    [profile.commute.daysPerWeek, profile.commute.oneWayDistanceKm, profile.commute.primaryMode]
  );

  const [input, setInput] = useState<CommuteImpactInput>(defaultInput);
  const [scenarioName, setScenarioName] = useState('');
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() =>
    loadValidatedStorage(SCENARIOS_STORAGE_KEY, z.array(SavedScenarioSchema), [])
  );
  const [sourcesOpen, setSourcesOpen] = useState(false);

  if (isLoading) {
    return <LoadingSkeleton label="Initializing commute impact simulator..." />;
  }

  if (isError || !snapshot) {
    return <ErrorState onRetry={() => void refetch()} />;
  }

  const result = evaluateCommuteImpact(input, snapshot.hourly, snapshot.aqi);

  const chartData = [
    {
      name: `Baseline (${result.baseline.label})`,
      tailpipe: result.baseline.weeklyDirectTailpipeKg,
      upstream: result.baseline.weeklyUpstreamLifecycleKg,
    },
    {
      name: `Alternative (${result.alternative.label})`,
      tailpipe: result.alternative.weeklyDirectTailpipeKg,
      upstream: result.alternative.weeklyUpstreamLifecycleKg,
    },
  ];

  const handleSaveScenario = () => {
    const label = scenarioName.trim() || `${result.baseline.label} → ${result.alternative.label}`;
    const next: SavedScenario[] = [
      {
        id: `scn-${Date.now()}`,
        name: label,
        input: { ...input, optionalWeeklyCostDelta: input.optionalWeeklyCostDelta ?? null },
      },
      ...savedScenarios,
    ].slice(0, 6);
    setSavedScenarios(next);
    saveValidatedStorage(SCENARIOS_STORAGE_KEY, z.array(SavedScenarioSchema), next);
    setScenarioName('');
  };

  const handleReset = () => {
    setInput(defaultInput);
  };

  const currentFactor = EMISSION_FACTORS[input.currentMode];
  const altFactor = EMISSION_FACTORS[input.alternativeMode];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commute & What-If Impact Simulator"
        description="Explore transparent CO2e emissions (direct tailpipe vs. upstream/lifecycle) and ambient PM2.5 exposure-time trade-offs."
        actions={
          <div className="flex flex-wrap gap-2">
            <ImpactSourcesDialog open={sourcesOpen} onOpenChange={setSourcesOpen} />

            <TactileButton type="button" variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </TactileButton>
          </div>
        }
      />

      {result.hazardousActiveTravelWarning ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-400/70 bg-red-50 p-4 text-sm text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-100"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-bold">{result.hazardousActiveTravelWarning}</div>
            <ul className="list-disc pl-5 text-xs">
              {result.saferAlternatives.map((alt) => (
                <li key={alt}>{alt}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Controls Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <InstrumentCard
            title="Commute Parameters"
            subtitle="Adjust distance, frequency, occupancy, and outdoor exposure duration."
          >
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <Label htmlFor="distance-slider">One-Way Distance</Label>
                  <span className="tabular-nums font-mono font-bold">
                    {input.oneWayDistanceKm} km
                  </span>
                </div>
                <input
                  id="distance-slider"
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={input.oneWayDistanceKm}
                  onChange={(e) =>
                    setInput((s) => ({ ...s, oneWayDistanceKm: Number(e.target.value) }))
                  }
                  className="w-full accent-[hsl(var(--primary))]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="trips-per-day">Trips per Day</Label>
                  <Input
                    id="trips-per-day"
                    type="number"
                    min={0}
                    max={6}
                    value={input.tripsPerDay}
                    onChange={(e) =>
                      setInput((s) => ({ ...s, tripsPerDay: Math.max(0, Number(e.target.value)) }))
                    }
                    className="min-h-[44px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="days-per-week">Working Days / Week</Label>
                  <Input
                    id="days-per-week"
                    type="number"
                    min={0}
                    max={7}
                    value={input.workingDaysPerWeek}
                    onChange={(e) =>
                      setInput((s) => ({
                        ...s,
                        workingDaysPerWeek: Math.max(0, Math.min(7, Number(e.target.value))),
                      }))
                    }
                    className="min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="base-outdoor-mins">Baseline Outdoor Min / Trip</Label>
                  <Input
                    id="base-outdoor-mins"
                    type="number"
                    min={0}
                    max={180}
                    value={input.currentOutdoorMinutesPerTrip}
                    onChange={(e) =>
                      setInput((s) => ({
                        ...s,
                        currentOutdoorMinutesPerTrip: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    className="min-h-[44px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="alt-outdoor-mins">Alternative Outdoor Min / Trip</Label>
                  <Input
                    id="alt-outdoor-mins"
                    type="number"
                    min={0}
                    max={180}
                    value={input.alternativeOutdoorMinutesPerTrip}
                    onChange={(e) =>
                      setInput((s) => ({
                        ...s,
                        alternativeOutdoorMinutesPerTrip: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    className="min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="forecast-window">Forecast Window</Label>
                  <select
                    id="forecast-window"
                    value={input.forecastWindow}
                    onChange={(e) =>
                      setInput((s) => ({
                        ...s,
                        forecastWindow: e.target.value as ForecastWindowOption,
                      }))
                    }
                    className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="morning_peak">Morning Peak (07:00–10:00)</option>
                    <option value="midday_dispersion">Midday Dispersion (13:00–16:00)</option>
                    <option value="evening_peak">Evening Peak (18:00–21:00)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cost-delta">Optional Weekly Fuel/Fare Diff</Label>
                  <Input
                    id="cost-delta"
                    type="number"
                    placeholder="Optional"
                    value={input.optionalWeeklyCostDelta ?? ''}
                    onChange={(e) =>
                      setInput((s) => ({
                        ...s,
                        optionalWeeklyCostDelta:
                          e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    className="min-h-[44px]"
                  />
                </div>
              </div>
            </div>
          </InstrumentCard>

          {/* Transport Selection Cards */}
          <InstrumentCard title="Current vs. Alternative Transport Mode">
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-xs font-semibold text-muted-foreground">
                  Current Baseline Mode
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ALL_MODES.map((m) => (
                    <TactileButton
                      key={`cur-${m}`}
                      type="button"
                      size="sm"
                      active={input.currentMode === m}
                      onClick={() => setInput((s) => ({ ...s, currentMode: m }))}
                      className="justify-start text-xs"
                    >
                      {EMISSION_FACTORS[m].label}
                    </TactileButton>
                  ))}
                </div>
                {currentFactor.supportsOccupancy ? (
                  <div className="mt-2 flex items-center gap-2">
                    <Label htmlFor="cur-occ" className="text-xs">
                      Baseline Vehicle Occupancy:
                    </Label>
                    <Input
                      id="cur-occ"
                      type="number"
                      min={1}
                      max={6}
                      value={input.currentOccupancy}
                      onChange={(e) =>
                        setInput((s) => ({
                          ...s,
                          currentOccupancy: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="h-9 w-20"
                    />
                  </div>
                ) : null}
              </div>

              <div className="border-t pt-3">
                <div className="mb-2 text-xs font-semibold text-muted-foreground">
                  Alternative Mode
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ALL_MODES.map((m) => (
                    <TactileButton
                      key={`alt-${m}`}
                      type="button"
                      size="sm"
                      active={input.alternativeMode === m}
                      onClick={() => setInput((s) => ({ ...s, alternativeMode: m }))}
                      className="justify-start text-xs"
                    >
                      {EMISSION_FACTORS[m].label}
                    </TactileButton>
                  ))}
                </div>
                {altFactor.supportsOccupancy ? (
                  <div className="mt-2 flex items-center gap-2">
                    <Label htmlFor="alt-occ" className="text-xs">
                      Alternative Vehicle Occupancy:
                    </Label>
                    <Input
                      id="alt-occ"
                      type="number"
                      min={1}
                      max={6}
                      value={input.alternativeOccupancy}
                      onChange={(e) =>
                        setInput((s) => ({
                          ...s,
                          alternativeOccupancy: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="h-9 w-20"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </InstrumentCard>
        </div>

        {/* Results & Charts */}
        <div className="space-y-5 lg:col-span-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <ImpactCard
              highlight
              label="Weekly CO2e Difference"
              value={`${result.weeklyDifferenceKg >= 0 ? '-' : '+'}${Math.abs(result.weeklyDifferenceKg)} kg`}
              detail={
                result.percentageDifference !== null
                  ? result.weeklyDifferenceKg >= 0
                    ? `${result.percentageDifference}% lower than baseline`
                    : `${Math.abs(result.percentageDifference)}% higher than baseline (negative savings)`
                  : 'Baseline is 0 kg CO2e/week'
              }
            />
            <ImpactCard
              label="Monthly CO2e Difference"
              value={`${result.monthlyDifferenceKg >= 0 ? '-' : '+'}${Math.abs(result.monthlyDifferenceKg)} kg`}
              detail="Calculated using 4.33 weeks/month"
            />
          </div>

          <InstrumentCard title="Baseline vs. Alternative Weekly CO2e">
            <div
              className="h-64 w-full rounded-xl border bg-background/60 p-2"
              role="img"
              aria-label="Baseline versus alternative weekly CO2e comparison chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} width={40} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="tailpipe"
                    stackId="a"
                    name="Direct Tailpipe (kg)"
                    fill={settings.highContrastCharts ? '#172B25' : '#245B45'}
                  />
                  <Bar
                    dataKey="upstream"
                    stackId="a"
                    name="Upstream / Lifecycle (kg)"
                    fill={settings.highContrastCharts ? '#991B1B' : '#A9C5A8'}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </InstrumentCard>

          <InstrumentCard
            title="Ambient Outdoor Exposure-Time Proxy"
            subtitle={result.exposure.windowLabel}
          >
            {result.exposure.hasPm25Forecast ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="recessed-well rounded-xl p-3">
                    <div className="text-xs text-muted-foreground">Baseline Proxy</div>
                    <div className="tabular-nums font-mono text-lg font-bold">
                      {result.exposure.baselineProxyUgHoursPerM3} µg·h/m³
                    </div>
                  </div>
                  <div className="recessed-well rounded-xl p-3">
                    <div className="text-xs text-muted-foreground">Alternative Proxy</div>
                    <div className="tabular-nums font-mono text-lg font-bold">
                      {result.exposure.alternativeProxyUgHoursPerM3} µg·h/m³
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{result.exposure.disclaimer}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Hourly PM2.5 forecast is unavailable; ambient exposure-time proxy cannot be
                calculated.
              </p>
            )}
          </InstrumentCard>

          <InstrumentCard title="Transparent Calculation Breakdown">
            <div className="space-y-2 text-xs text-muted-foreground">
              <div>
                <strong className="text-foreground">Baseline:</strong>{' '}
                {result.baseline.formulaDescription} ={' '}
                <strong className="font-mono text-foreground">
                  {result.baseline.weeklyTotalKg} kg CO2e/wk
                </strong>
              </div>
              <div>
                <strong className="text-foreground">Alternative:</strong>{' '}
                {result.alternative.formulaDescription} ={' '}
                <strong className="font-mono text-foreground">
                  {result.alternative.weeklyTotalKg} kg CO2e/wk
                </strong>
              </div>
            </div>
          </InstrumentCard>

          {/* What-If Scenario Builder */}
          <InstrumentCard title="Save What-If Scenario">
            <div className="space-y-3">
              <div className="flex gap-2">
                <label htmlFor="scenario-name" className="sr-only">
                  Scenario name
                </label>
                <Input
                  id="scenario-name"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="Optional scenario name (e.g. Metro Winter Shift)"
                  className="min-h-[44px]"
                />
                <TactileButton type="button" variant="default" onClick={handleSaveScenario}>
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>Save Scenario</span>
                </TactileButton>
              </div>

              {savedScenarios.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {savedScenarios.map((sc) => (
                    <TactileButton
                      key={sc.id}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setInput(sc.input)}
                      className={cn('text-xs')}
                    >
                      {sc.name}
                    </TactileButton>
                  ))}
                </div>
              ) : null}
            </div>
          </InstrumentCard>
        </div>
      </div>
    </div>
  );
}
