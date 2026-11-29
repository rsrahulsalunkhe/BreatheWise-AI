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
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { SourceAttribution } from '@/components/shared/source-attribution';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/state-views';
import { EMISSION_FACTORS, EMISSION_FACTORS_VERSION } from '@/data/knowledge-base/emission-factors';
import { compareCommuteModes } from '@/domain/emissions/emissions-calculator';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useAppState } from '@/app/providers/app-state-context';

export default function SustainableCommutePage() {
  const { profile, settings } = useAppState();
  const { data: snapshot, isLoading, isError, refetch } = useAirQuality();

  if (isLoading) {
    return <LoadingSkeleton label="Evaluating all 10 transport modes..." />;
  }

  if (isError || !snapshot) {
    return <ErrorState onRetry={() => void refetch()} />;
  }

  const rows = compareCommuteModes(profile.commute, snapshot.aqi);
  const baselineLabel = EMISSION_FACTORS[profile.commute.primaryMode].label;
  const weeklyKm = profile.commute.oneWayDistanceKm * 2 * profile.commute.daysPerWeek;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sustainable Commute Comparator"
        description={`Comparing direct tailpipe and upstream/lifecycle CO2e across 10 modes for ${weeklyKm} km/week (baseline: ${baselineLabel}).`}
      />

      <InstrumentCard
        title="Weekly Direct Tailpipe vs. Upstream / Lifecycle CO2e (kg/week)"
        subtitle="Electric vehicles and electric rail have zero street-level tailpipe exhaust but still carry electricity-generation emissions."
      >
        <div
          className="h-80 w-full rounded-xl border bg-background/60 p-2"
          role="img"
          aria-label="Weekly direct tailpipe and upstream CO2e emissions comparison bar chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={62}
              />
              <YAxis tick={{ fontSize: 12 }} width={40} />
              <Tooltip />
              <Legend />
              <Bar
                dataKey="weeklyDirectKg"
                stackId="co2"
                name="Direct Tailpipe (kg)"
                fill={settings.highContrastCharts ? '#172B25' : '#245B45'}
              />
              <Bar
                dataKey="weeklyUpstreamKg"
                stackId="co2"
                name="Upstream / Electricity (kg)"
                fill={settings.highContrastCharts ? '#991B1B' : '#A9C5A8'}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <SourceAttribution
          className="mt-3"
          source={`Emission Factors v${EMISSION_FACTORS_VERSION} (DEFRA / IEA Reference)`}
        />
      </InstrumentCard>

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <InstrumentCard
            key={row.mode}
            title={row.label}
            subtitle={
              row.smogSuitability === 'optimal'
                ? 'Suitable at current US AQI'
                : row.smogSuitability === 'caution_mask'
                  ? 'Use fitted N95/FFP2 mask & side-street route'
                  : 'Avoid open-air walking/cycling/riding during unhealthy/hazardous AQI'
            }
            headerAction={
              row.mode === profile.commute.primaryMode ? (
                <Badge>Current Baseline</Badge>
              ) : row.co2eSavingsPercentVsBaseline !== null ? (
                <Badge variant="secondary">
                  {row.co2eSavingsPercentVsBaseline >= 0
                    ? `-${row.co2eSavingsPercentVsBaseline}% CO2e`
                    : `+${Math.abs(row.co2eSavingsPercentVsBaseline)}% CO2e`}
                </Badge>
              ) : (
                <Badge variant="outline">0 Baseline</Badge>
              )
            }
            className={row.mode === profile.commute.primaryMode ? 'border-primary/60' : ''}
          >
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="recessed-well rounded-xl p-2.5">
                <div className="text-muted-foreground">Tailpipe/wk</div>
                <div className="tabular-nums font-mono font-bold text-foreground">
                  {row.weeklyDirectKg} kg
                </div>
              </div>
              <div className="recessed-well rounded-xl p-2.5">
                <div className="text-muted-foreground">Upstream/wk</div>
                <div className="tabular-nums font-mono font-bold text-foreground">
                  {row.weeklyUpstreamKg} kg
                </div>
              </div>
              <div className="recessed-well rounded-xl p-2.5">
                <div className="text-muted-foreground">Total/wk</div>
                <div className="tabular-nums font-mono font-bold text-foreground">
                  {row.weeklyTotalKg} kg
                </div>
              </div>
            </div>
          </InstrumentCard>
        ))}
      </div>
    </div>
  );
}
