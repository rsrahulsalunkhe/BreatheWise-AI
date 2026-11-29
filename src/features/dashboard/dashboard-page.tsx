import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bot, CalendarDays, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { AqiBadge } from '@/components/shared/aqi-badge';
import { AQIGauge } from '@/components/charts/aqi-gauge';
import { InstrumentCard } from '@/components/shared/instrument-card';

const ForecastChart = lazy(() =>
  import('@/components/charts/forecast-chart').then((m) => ({ default: m.ForecastChart }))
);
import { ImpactCard } from '@/components/shared/impact-card';
import { RecommendationCard } from '@/components/shared/recommendation-card';
import { FreshnessIndicator } from '@/components/shared/freshness-indicator';
import { StatusIndicator } from '@/components/shared/status-indicator';
import { LocationPicker } from '@/components/shared/location-picker';
import { SmogAlertPanel } from '@/components/shared/smog-alert-panel';
import { TactileButton } from '@/components/ui/tactile-button';
import { LoadingSkeleton } from '@/components/feedback/state-views';
import { PollutantBreakdown } from '@/features/air-quality/pollutant-breakdown';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useAppState } from '@/app/providers/app-state-context';
import {
  classifyAqi,
  findLowestExposureWindow,
  getAqiMeta,
  getRecommendedActivityWindows,
} from '@/domain/air-quality/aqi';
import { calculateHouseholdExposure } from '@/domain/exposure/exposure-calculator';
import { generatePrioritizedActions } from '@/domain/recommendations/recommendation-engine';
import { formatHourLabel } from '@/lib/utils';

export default function DashboardPage() {
  const { profile, settings, updateSettings } = useAppState();
  const {
    data: snapshot,
    isLoading,
    isError,
    error,
    isFetching,
    isStale,
    refetch,
  } = useAirQuality();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Household Air Monitor (${profile.householdSize} Members)`}
          description="Location-aware US AQI telemetry, family PM2.5 exposure, and explainable low-emission decisions."
        />
        <LoadingSkeleton label="Retrieving regional air quality model and household profile..." />
      </div>
    );
  }

  if (isError || !snapshot) {
    const errorMessage =
      error instanceof Error ? error.message : 'Live Open-Meteo data is currently unavailable.';

    return (
      <div className="space-y-6">
        <PageHeader
          title={`Household Air Monitor (${profile.householdSize} Members)`}
          description="Regional air quality data is currently unavailable."
        />
        <LocationPicker
          activeCityName={settings.customLocation?.name ?? settings.selectedCityId}
          activeRegion={settings.customLocation?.region ?? 'Selected Region'}
          activeCountry={settings.customLocation?.country ?? ''}
          activeTimezone={settings.customLocation?.timezone ?? 'Local'}
        />
        <InstrumentCard title="Data Unavailable" subtitle={errorMessage}>
          <div className="flex flex-wrap gap-3">
            <TactileButton type="button" variant="default" onClick={() => void refetch()}>
              Retry Live Fetch
            </TactileButton>
            <TactileButton
              type="button"
              variant="outline"
              onClick={() => updateSettings({ ...settings, dataMode: 'offline-demo' })}
            >
              Switch to Offline Demo Scenario
            </TactileButton>
          </div>
        </InstrumentCard>
      </div>
    );
  }

  const aqiMeta = getAqiMeta(snapshot.category);
  const exposure = calculateHouseholdExposure(snapshot, profile);
  const bestWindow = findLowestExposureWindow(snapshot.hourly);
  const activityWindows = getRecommendedActivityWindows(snapshot.hourly);
  const topActions = generatePrioritizedActions(snapshot, profile, isStale).slice(0, 3);
  const showSmogWarning = snapshot.aqi >= Math.min(151, settings.alertsThresholdAqi);

  const dataModeLabel =
    snapshot.dataModeState === 'demo-scenario'
      ? 'Demo Scenario (Fictionalized)'
      : isStale
        ? 'Cached Model Data'
        : 'Live Open-Meteo Model';

  const forecastTimeFormatted = new Date(snapshot.forecastTime).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Household Air Monitor (${profile.householdSize} Members)`}
        description="Location-aware US AQI telemetry, family PM2.5 exposure, and explainable low-emission decisions."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusIndicator
              label={dataModeLabel}
              tone={snapshot.dataModeState === 'demo-scenario' ? 'warning' : 'good'}
            />
            <FreshnessIndicator
              updatedAt={snapshot.updatedAt}
              isFetching={isFetching}
              onRefresh={() => void refetch()}
            />
            <TactileButton variant="default" asChild>
              <Link to="/assistant">
                <Bot className="h-4 w-4" aria-hidden="true" />
                <span>Ask AI Assistant</span>
              </Link>
            </TactileButton>
          </div>
        }
      />

      {/* 10. Smog Alert Mode (Very Unhealthy / Hazardous / Stale) + Advisory Banner */}
      <SmogAlertPanel snapshot={snapshot} isStale={isStale} />

      {showSmogWarning && snapshot.aqi < 201 ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-red-400/70 bg-red-50 p-4 text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-100 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5 text-sm">
              <div className="font-bold">
                Smog Advisory Active — {snapshot.aqi} US AQI ({aqiMeta.label})
              </div>
              <p>
                Keep windows sealed during thermal inversion peaks, run HEPA filtration, and wear
                fitted N95/FFP2 respirators for essential outdoor trips.
              </p>
            </div>
          </div>
          <TactileButton variant="outline" size="sm" asChild className="shrink-0 bg-background">
            <Link to="/planner">Open Protected Routine</Link>
          </TactileButton>
        </div>
      ) : null}

      {/* Location Picker & Telemetry Metadata */}
      <LocationPicker
        activeCityName={snapshot.locationName}
        activeRegion={snapshot.region}
        activeCountry={snapshot.country}
        activeTimezone={snapshot.timezone}
      />

      {/* 1. Large Skeuomorphic AQI Gauge + 2. Severity + 9. AI Daily Briefing */}
      <section aria-label="Primary air quality instruments" className="grid gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <AQIGauge
            aqi={snapshot.aqi}
            category={snapshot.category}
            locationName={`${snapshot.locationName}, ${snapshot.country}`}
            dominantPollutant={snapshot.dominantPollutant}
            className="h-full"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-span-8">
          {/* 9. AI Daily Briefing Card */}
          <InstrumentCard
            recessed
            title="AI Daily Briefing"
            subtitle={`Forecast time: ${forecastTimeFormatted} · Scale: US AQI (0–500)`}
            headerAction={<AqiBadge aqi={snapshot.aqi} category={snapshot.category} />}
          >
            <p className="text-sm leading-relaxed text-[hsl(var(--instrument-fg))]">
              In <strong>{snapshot.locationName}</strong>, current air quality is{' '}
              <strong>
                {snapshot.aqi} US AQI ({aqiMeta.label})
              </strong>{' '}
              with <strong>{snapshot.inversionRisk}</strong> thermal inversion risk.{' '}
              {bestWindow
                ? `Your cleanest 3-hour window is ${formatHourLabel(bestWindow.startTimestamp)}–${formatHourLabel(bestWindow.endTimestamp)} (~${bestWindow.averageAqi} US AQI, ${bestWindow.peakReductionPercent}% lower than peak). `
                : ''}
              Indoor PM2.5 is estimated at <strong>{exposure.indoorPm25} µg/m³</strong> (
              {exposure.indoorReductionPercent}% below outdoor levels).
            </p>
          </InstrumentCard>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImpactCard
              label="Estimated Indoor PM2.5"
              value={`${exposure.indoorPm25} µg/m³`}
              detail={`Outdoor model PM2.5: ${exposure.outdoorPm25} µg/m³`}
            />
            <ImpactCard
              label="Lowest-Exposure Window"
              value={
                bestWindow
                  ? `${formatHourLabel(bestWindow.startTimestamp)}–${formatHourLabel(bestWindow.endTimestamp)}`
                  : '13:30–16:00'
              }
              detail={
                bestWindow
                  ? `~${bestWindow.averageAqi} US AQI (-${bestWindow.peakReductionPercent}% vs peak)`
                  : 'Afternoon dispersion dip'
              }
            />
          </div>
        </div>
      </section>

      {/* 3. Current Pollutant Concentrations + 4. 24-Hour Forecast Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <InstrumentCard
            title="24-Hour US AQI & PM2.5 Forecast"
            subtitle={`Local timezone: ${snapshot.timezone}`}
          >
            <Suspense
              fallback={
                <div
                  className="recessed-well flex h-72 items-center justify-center rounded-xl border text-xs text-muted-foreground"
                  role="status"
                >
                  Loading 24-hour forecast chart...
                </div>
              }
            >
              <ForecastChart hourly={snapshot.hourly} highContrast={settings.highContrastCharts} />
            </Suspense>
          </InstrumentCard>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <PollutantBreakdown snapshot={snapshot} />
        </div>
      </div>

      {/* 5. Multi-Day Forecast + 6. Recommended Activity Windows with Uncertainty */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <InstrumentCard
            title="Multi-Day US AQI Outlook"
            subtitle="Range & forecast uncertainty increase beyond 24 hours."
            headerAction={<CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {snapshot.multiDay.map((day) => {
                const maxCategory = classifyAqi(day.maxAqi);
                return (
                  <div key={day.date} className="recessed-well rounded-xl border p-3.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{day.date}</span>
                      <Badge variant="outline">Uncertainty: {day.uncertainty}</Badge>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="tabular-nums font-mono text-lg font-bold text-foreground">
                        {day.minAqi}–{day.maxAqi} US AQI
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ~{day.avgPm25} µg/m³ PM2.5
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Peak category: {getAqiMeta(maxCategory).label}
                    </div>
                  </div>
                );
              })}
            </div>
          </InstrumentCard>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <InstrumentCard
            title="Recommended Activity Windows"
            subtitle="Timed to atmospheric mixing-layer dispersion with uncertainty ratings."
            headerAction={<Clock className="h-5 w-5 text-primary" aria-hidden="true" />}
          >
            <div className="space-y-3">
              {activityWindows.map((win) => (
                <div key={win.id} className="recessed-well rounded-xl border p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {win.label} ({win.timeRange})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={win.suitability === 'recommended' ? 'default' : 'secondary'}>
                        ~{win.averageAqi} US AQI
                      </Badge>
                      <Badge variant="outline">Uncertainty: {win.uncertainty}</Badge>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">{win.guidance}</p>
                </div>
              ))}
            </div>
          </InstrumentCard>
        </div>
      </div>

      {/* 7. Family-Specific Precautions */}
      <InstrumentCard
        title="Household-Specific Precautions"
        subtitle={`Tailored to your ${profile.householdSize}-member household composition and sensitivity preferences.`}
        headerAction={<ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {exposure.groupResults.map((group) => (
            <div key={group.groupId} className="recessed-well rounded-xl border p-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {group.groupLabel} ({group.count})
                </span>
                <Badge variant={group.riskTier === 'critical' ? 'default' : 'secondary'}>
                  {group.riskTier}
                </Badge>
              </div>
              <div className="tabular-nums mt-2 font-mono text-base font-bold text-foreground">
                {group.whoSafeRatio}× WHO 24h reference
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {group.riskTier === 'critical' || group.riskTier === 'high'
                  ? 'Shift exercise indoors and use well-fitted N95/FFP2 masks for unavoidable transit.'
                  : 'Limit prolonged vigorous outdoor exertion during peak smog hours.'}
              </p>
            </div>
          ))}
        </div>
      </InstrumentCard>

      {/* 8. Today's Three Highest-Priority Actions */}
      <section aria-label="Today's top three priority actions" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Today&apos;s Three Highest-Priority Actions</span>
          </h2>
          <TactileButton variant="outline" size="sm" asChild>
            <Link to="/planner">View Full Daily Routine</Link>
          </TactileButton>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {topActions.map((action) => (
            <RecommendationCard key={action.id} action={action} />
          ))}
        </div>
      </section>
    </div>
  );
}
