import { AlertTriangle, CheckCircle2, Circle, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { TactileButton } from '@/components/ui/tactile-button';
import { TactileSwitch } from '@/components/ui/tactile-switch';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { StatusIndicator } from '@/components/shared/status-indicator';
import { LoadingSkeleton } from '@/components/feedback/state-views';
import { ENVIRONMENTAL_AUTHORITIES } from '@/data/knowledge-base/smog-guidance';
import {
  calculateChecklistCompletion,
  generateIndoorRecommendations,
  getIndoorMeasurementStatus,
} from '@/domain/exposure/indoor-advisor';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useAppState } from '@/app/providers/app-state-context';
import type { BudgetPreference, CookingFuelType } from '@/types/family';
import type {
  CleaningHabit,
  IncenseCandleUsage,
  SmokingExposure,
  VentilationHabit,
} from '@/types/indoor';
import { cn } from '@/lib/utils';

export default function IndoorAirPage() {
  const { profile, indoorAssessment, updateIndoorAssessment } = useAppState();
  const { data: snapshot, isLoading } = useAirQuality();

  if (isLoading) {
    return <LoadingSkeleton label="Loading indoor air protection console..." />;
  }

  const measurement = getIndoorMeasurementStatus(indoorAssessment.manualIndoorPm25);
  const recommendations = generateIndoorRecommendations(
    indoorAssessment,
    profile,
    snapshot ? { aqi: snapshot.aqi } : null
  );
  const progress = calculateChecklistCompletion(
    recommendations,
    indoorAssessment.completedChecklistIds
  );

  const toggleChecklistItem = (id: string) => {
    const exists = indoorAssessment.completedChecklistIds.includes(id);
    const nextIds = exists
      ? indoorAssessment.completedChecklistIds.filter((item) => item !== id)
      : [...indoorAssessment.completedChecklistIds, id];
    updateIndoorAssessment({
      ...indoorAssessment,
      completedChecklistIds: nextIds,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Indoor Air Protection Console"
        description="Smart-home-inspired assessment and evidence-informed checklist for realistic, affordable indoor air protection."
        actions={
          <StatusIndicator
            label={indoorAssessment.severeSmogMode ? 'Severe-Smog Mode Active' : 'Standard Mode'}
            tone={indoorAssessment.severeSmogMode ? 'alert' : 'good'}
          />
        }
      />

      {/* Top Console Row: Indoor Sensor Integrity Display + Severe Smog Mode + Checklist Progress */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <InstrumentCard
            recessed
            title="Indoor Air Quality Reading"
            subtitle="Indoor AQI is never fabricated or derived from outdoor readings."
            headerAction={
              <Badge
                variant="outline"
                className="border-[hsl(var(--instrument-border))] text-[hsl(var(--instrument-fg))]"
              >
                {measurement.sourceLabel}
              </Badge>
            }
          >
            <div className="space-y-4">
              <div className="tabular-nums font-mono text-2xl font-bold text-[hsl(var(--instrument-fg))]">
                {measurement.displayValue}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="manual-indoor-pm25"
                  className="text-xs text-[hsl(var(--instrument-muted))]"
                >
                  Optional: Enter Your Indoor PM2.5 Sensor Reading (µg/m³)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="manual-indoor-pm25"
                    type="number"
                    min={0}
                    max={999}
                    placeholder="Leave blank if unmeasured"
                    value={indoorAssessment.manualIndoorPm25 ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateIndoorAssessment({
                        ...indoorAssessment,
                        manualIndoorPm25: val === '' ? null : Math.max(0, Number(val)),
                      });
                    }}
                    className="min-h-[44px] border-[hsl(var(--instrument-border))] bg-[hsl(var(--instrument-bg))] text-[hsl(var(--instrument-fg))]"
                  />
                  {indoorAssessment.manualIndoorPm25 !== null ? (
                    <TactileButton
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        updateIndoorAssessment({ ...indoorAssessment, manualIndoorPm25: null })
                      }
                    >
                      Clear
                    </TactileButton>
                  ) : null}
                </div>
              </div>
            </div>
          </InstrumentCard>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <InstrumentCard
            title="Household Protection Checklist Progress"
            subtitle="Tracks completed actions only — does not represent measured indoor air quality improvement."
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>{progress.label}</span>
                <span className="tabular-nums font-mono">
                  {progress.completedCount} / {progress.totalCount} actions
                </span>
              </div>
              <Progress value={progress.percent} aria-label={progress.label} />
            </div>
          </InstrumentCard>

          <TactileSwitch
            id="severe-smog-mode"
            label="Severe-Smog Mode"
            description="Prioritizes high-impact indoor source control, ventilation caution, and cleaner-air room preparation."
            checked={indoorAssessment.severeSmogMode}
            onCheckedChange={(checked) =>
              updateIndoorAssessment({ ...indoorAssessment, severeSmogMode: checked })
            }
          />
        </div>
      </div>

      {/* Severe-Smog & Combustion Safety Warning */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-amber-400/70 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100"
      >
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Room Safety &amp; Carbon Monoxide Warning</p>
          <p>
            Never seal a room airtight in a way that creates combustion fumes, carbon monoxide
            accumulation, overheating, or blocks emergency exits. Keep rooms with gas or solid-fuel
            appliances safely ventilated.
          </p>
        </div>
      </div>

      {/* Household Indoor Assessment Form */}
      <InstrumentCard
        title="Household Indoor Assessment"
        subtitle="Tailors recommendations across all 7 categories to your home setup and budget."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="indoor-rooms">Number of Rooms</Label>
            <Input
              id="indoor-rooms"
              type="number"
              min={1}
              max={12}
              value={indoorAssessment.numberOfRooms}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  numberOfRooms: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                })
              }
              className="min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="indoor-cooking">Cooking Method</Label>
            <select
              id="indoor-cooking"
              value={indoorAssessment.cookingMethod}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  cookingMethod: e.target.value as CookingFuelType,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="electric_induction">Electric / Induction</option>
              <option value="gas">Gas / LPG</option>
              <option value="solid_fuel">Solid Fuel / Biomass</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="indoor-budget">Available Budget</Label>
            <select
              id="indoor-budget"
              value={indoorAssessment.budget}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  budget: e.target.value as BudgetPreference,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="constrained">Zero-Cost / Budget Constrained</option>
              <option value="moderate">Moderate</option>
              <option value="flexible">Flexible</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="indoor-smoking">Smoking Exposure</Label>
            <select
              id="indoor-smoking"
              value={indoorAssessment.smokingExposure}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  smokingExposure: e.target.value as SmokingExposure,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="none">None</option>
              <option value="occasional_balcony">Balcony / Near Doors</option>
              <option value="indoor">Indoors</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="indoor-incense">Incense or Candle Usage</Label>
            <select
              id="indoor-incense"
              value={indoorAssessment.incenseOrCandleUsage}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  incenseOrCandleUsage: e.target.value as IncenseCandleUsage,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="never">Never</option>
              <option value="occasional">Occasional</option>
              <option value="daily">Daily</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="indoor-cleaning">Cleaning Habits</Label>
            <select
              id="indoor-cleaning"
              value={indoorAssessment.cleaningHabit}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  cleaningHabit: e.target.value as CleaningHabit,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="dry_sweep_broom">Dry Sweeping / Broom</option>
              <option value="damp_mop">Damp Mopping / Cloth</option>
              <option value="hepa_vacuum">HEPA Vacuum + Damp Mop</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="indoor-ventilation">Window Ventilation Habits</Label>
            <select
              id="indoor-ventilation"
              value={indoorAssessment.ventilationHabit}
              onChange={(e) =>
                updateIndoorAssessment({
                  ...indoorAssessment,
                  ventilationHabit: e.target.value as VentilationHabit,
                })
              }
              className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="always_open">Kept Open Most of Day</option>
              <option value="morning_evening">Morning &amp; Evening</option>
              <option value="midday_only">Midday Only</option>
              <option value="kept_closed">Kept Closed During Smog</option>
            </select>
          </div>

          <TactileSwitch
            id="indoor-purifier-switch"
            label="Air Purifier Available"
            checked={indoorAssessment.hasAirPurifier}
            onCheckedChange={(checked) =>
              updateIndoorAssessment({ ...indoorAssessment, hasAirPurifier: checked })
            }
          />

          <TactileSwitch
            id="indoor-exhaust-switch"
            label="Kitchen Exhaust Available"
            checked={indoorAssessment.hasKitchenExhaust}
            onCheckedChange={(checked) =>
              updateIndoorAssessment({ ...indoorAssessment, hasKitchenExhaust: checked })
            }
          />
        </div>
      </InstrumentCard>

      {/* Actionable Room & Household Checklist Cards */}
      <section aria-label="Indoor protection checklist" className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
          <span>Household Protection Checklist</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map((rec) => {
            const checked = indoorAssessment.completedChecklistIds.includes(rec.id);
            const source = ENVIRONMENTAL_AUTHORITIES[rec.evidenceSourceId];

            return (
              <InstrumentCard
                key={rec.id}
                title={rec.categoryLabel}
                subtitle={`Relevant to: ${rec.relevantMembers.join(', ')}`}
                className={cn(checked && 'border-primary/60 bg-secondary/40')}
                headerAction={<Badge variant="secondary">{rec.costCategory}</Badge>}
              >
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-semibold text-foreground">What to do: </span>
                    <span className="text-foreground">{rec.whatToDo}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <strong className="text-foreground">Why it helps: </strong>
                    {rec.whyItHelps}
                  </div>
                  <div className="recessed-well rounded-xl border p-3 text-xs text-muted-foreground">
                    <div>
                      <strong className="text-foreground">Limitations: </strong>
                      {rec.limitations.join(' ')}
                    </div>
                    {source ? (
                      <div className="mt-1.5">
                        <strong className="text-foreground">Evidence: </strong>
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
                        >
                          {source.authority} — {source.title}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    ) : null}
                  </div>

                  <TactileButton
                    type="button"
                    size="sm"
                    active={checked}
                    onClick={() => toggleChecklistItem(rec.id)}
                    className="w-full"
                  >
                    {checked ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Completed in Checklist</span>
                      </>
                    ) : (
                      <>
                        <Circle className="h-4 w-4" aria-hidden="true" />
                        <span>Mark Action Completed</span>
                      </>
                    )}
                  </TactileButton>
                </div>
              </InstrumentCard>
            );
          })}
        </div>
      </section>

      {/* Evidence Note & Educational Disclaimer */}
      <InstrumentCard>
        <div className="flex items-start gap-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="space-y-1.5">
            <p>
              <strong className="text-foreground">Evidence Note:</strong> Houseplants, water bowls,
              Himalayan salt lamps, and air-freshening fragrances do <strong>not</strong> provide
              effective protection against severe particulate (PM2.5) pollution.
            </p>
            <p>
              <strong className="text-foreground">Educational Disclaimer:</strong> BreatheWise AI
              provides environmental guidance based on WHO, U.S. EPA, ASHRAE, and LBNL resources. It
              is not a medical device and does not replace professional medical advice.
            </p>
          </div>
        </div>
      </InstrumentCard>
    </div>
  );
}
