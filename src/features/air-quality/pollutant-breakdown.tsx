import { ExternalLink, Info } from 'lucide-react';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { PollutantMeter } from '@/components/shared/pollutant-meter';
import { SourceAttribution } from '@/components/shared/source-attribution';
import type { AirQualitySnapshot } from '@/types/air-quality';

export function PollutantBreakdown({ snapshot }: { snapshot: AirQualitySnapshot }) {
  const { pollutants } = snapshot;

  const meters = [
    {
      key: 'pm25',
      label: 'PM2.5',
      value: pollutants.pm25,
      unit: 'µg/m³',
      maxScale: 250,
      whoGuideline: 15,
      description: 'Fine respirable particles',
    },
    {
      key: 'pm10',
      label: 'PM10',
      value: pollutants.pm10,
      unit: 'µg/m³',
      maxScale: 350,
      whoGuideline: 45,
      description: 'Coarse dust & road soot',
    },
    {
      key: 'no2',
      label: 'NO2',
      value: pollutants.no2,
      unit: 'µg/m³',
      maxScale: 120,
      whoGuideline: 25,
      description: 'Traffic & gas combustion',
    },
    {
      key: 'o3',
      label: 'O3 (Ozone)',
      value: pollutants.o3,
      unit: 'µg/m³',
      maxScale: 140,
      whoGuideline: 100,
      description: 'Ground-level ozone',
    },
    {
      key: 'co',
      label: 'CO',
      value: pollutants.co,
      unit: 'mg/m³',
      maxScale: 5,
      whoGuideline: 4,
      description: 'Carbon monoxide',
    },
    {
      key: 'so2',
      label: 'SO2',
      value: pollutants.so2,
      unit: 'µg/m³',
      maxScale: 100,
      whoGuideline: 40,
      description: 'Sulphur dioxide',
    },
  ];

  return (
    <InstrumentCard
      title="Current Pollutant Concentrations"
      subtitle={`Thermal inversion risk: ${snapshot.inversionRisk}`}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {meters.map((m) =>
          m.value !== null ? (
            <PollutantMeter
              key={m.key}
              label={m.label}
              value={m.value}
              unit={m.unit}
              maxScale={m.maxScale}
              whoGuideline={m.whoGuideline}
              description={m.description}
            />
          ) : (
            <div key={m.key} className="rounded-xl border bg-card/80 p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold">{m.label}</span>
                <span className="font-mono text-sm text-muted-foreground">N/A</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Reading unavailable in current model response.
              </p>
            </div>
          )
        )}
      </div>

      <div className="recessed-well mt-4 space-y-2 rounded-xl border p-3.5 text-xs text-muted-foreground">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1">
            <p>
              <strong className="text-foreground">US AQI vs. India CPCB AQI:</strong> This dashboard
              displays <strong>US AQI</strong> (0–500 scale) from Open-Meteo. India&apos;s CPCB
              National Air Quality Index uses different pollutant breakpoints and 24-hour averaging;
              values are not directly interchangeable.{' '}
              <a
                href="https://cpcb.nic.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
              >
                Official CPCB Resources
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </p>
            <p>
              Open-Meteo provides regional atmospheric model estimates, not guaranteed street-level
              or indoor sensor measurements.
            </p>
          </div>
        </div>
      </div>

      <SourceAttribution
        className="mt-3"
        source={
          snapshot.source === 'live-open-meteo'
            ? 'Open-Meteo Air Quality API (HTTPS)'
            : 'Bundled Demo Scenario (Fictionalized Winter Smog Fixture)'
        }
      />
    </InstrumentCard>
  );
}
