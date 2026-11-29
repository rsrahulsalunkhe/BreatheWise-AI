import { useMemo, useState, type SyntheticEvent } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { TactileButton } from '@/components/ui/tactile-button';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { ImpactCard } from '@/components/shared/impact-card';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/state-views';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useAppState } from '@/app/providers/app-state-context';
import { ROUTINE_TYPE_LABELS } from '@/data/fixtures/default-routine';
import { classifyAqi, getAqiMeta } from '@/domain/air-quality/aqi';
import {
  formatMinuteOfDay,
  optimizeDailyRoutine,
  parseTimeToMinute,
} from '@/domain/recommendations/routine-scheduler';
import { formatHourLabel } from '@/lib/utils';
import type { CommuteMode } from '@/types/family';
import type {
  ActivityEnvironment,
  ActivityFlexibility,
  ActivityIntensity,
  ApplicableHouseholdGroup,
  RecommendationDecision,
  RoutineActivity,
  RoutineActivityType,
} from '@/types/routine';

type PeriodKey = 'morning' | 'afternoon' | 'evening';

function getPeriod(minute: number): PeriodKey {
  if (minute < 12 * 60) return 'morning';
  if (minute < 17 * 60) return 'afternoon';
  return 'evening';
}

const PERIOD_TITLES: Record<PeriodKey, string> = {
  morning: 'Morning Timeline (00:00 – 11:59)',
  afternoon: 'Afternoon Timeline (12:00 – 16:59)',
  evening: 'Evening Timeline (17:00 – 23:59)',
};

const EMPTY_FORM_STATE = {
  type: 'custom' as RoutineActivityType,
  name: '',
  startTime: '14:00',
  durationMinutes: 30,
  environment: 'outdoor' as ActivityEnvironment,
  flexibility: 'flexible' as ActivityFlexibility,
  intensity: 'moderate' as ActivityIntensity,
  transportMode: 'none' as CommuteMode | 'none',
  applicableMember: 'household' as ApplicableHouseholdGroup,
};

export default function RoutinePlannerPage() {
  const { profile, routineActivities, updateRoutineActivities, resetRoutineActivities } =
    useAppState();
  const { data: snapshot, isLoading, isError, refetch } = useAirQuality();

  const [decisions, setDecisions] = useState<Record<string, RecommendationDecision>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState(EMPTY_FORM_STATE);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const plan = useMemo(() => {
    if (!snapshot) return null;
    return optimizeDailyRoutine(
      routineActivities,
      snapshot.hourly,
      profile,
      { aqi: snapshot.aqi, pollutants: snapshot.pollutants },
      decisions
    );
  }, [snapshot, routineActivities, profile, decisions]);

  if (isLoading) {
    return <LoadingSkeleton label="Building your personalized daily routine..." />;
  }

  if (isError || !snapshot || !plan) {
    return <ErrorState onRetry={() => void refetch()} />;
  }

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM_STATE);
    setShowAddForm(true);
  };

  const handleOpenEdit = (act: RoutineActivity) => {
    setEditingId(act.id);
    setFormState({
      type: act.type,
      name: act.name,
      startTime: formatMinuteOfDay(act.startMinute),
      durationMinutes: act.durationMinutes,
      environment: act.environment,
      flexibility: act.flexibility,
      intensity: act.intensity,
      transportMode: act.transportMode,
      applicableMember: act.applicableMember,
    });
    setShowAddForm(true);
  };

  const handleSaveActivity = (event: SyntheticEvent) => {
    event.preventDefault();
    const trimmedName = formState.name.trim() || ROUTINE_TYPE_LABELS[formState.type];
    const startMinute = parseTimeToMinute(formState.startTime);

    if (editingId) {
      updateRoutineActivities(
        routineActivities.map((item) =>
          item.id === editingId
            ? {
                ...item,
                type: formState.type,
                name: trimmedName,
                startMinute,
                durationMinutes: Math.max(10, Math.min(480, formState.durationMinutes)),
                environment: formState.environment,
                flexibility: formState.flexibility,
                intensity: formState.intensity,
                transportMode: formState.transportMode,
                applicableMember: formState.applicableMember,
              }
            : item
        )
      );
    } else {
      const nextActivity: RoutineActivity = {
        id: `act-${Date.now()}`,
        type: formState.type,
        name: trimmedName,
        startMinute,
        durationMinutes: Math.max(10, Math.min(480, formState.durationMinutes)),
        environment: formState.environment,
        flexibility: formState.flexibility,
        intensity: formState.intensity,
        transportMode: formState.transportMode,
        applicableMember: formState.applicableMember,
      };
      updateRoutineActivities([...routineActivities, nextActivity]);
    }

    setShowAddForm(false);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    updateRoutineActivities(routineActivities.filter((a) => a.id !== id));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= routineActivities.length) return;
    const copy = [...routineActivities];
    const currentItem = copy[index];
    const targetItem = copy[target];
    if (!currentItem || !targetItem) return;
    copy[index] = targetItem;
    copy[target] = currentItem;
    updateRoutineActivities(copy);
  };

  const handleDecision = (id: string, next: RecommendationDecision) => {
    setDecisions((prev) => ({
      ...prev,
      [id]: prev[id] === next ? 'pending' : next,
    }));
  };

  const handleRegenerate = () => {
    setDecisions({});
    void refetch();
  };

  const handleReset = () => {
    setDecisions({});
    resetRoutineActivities();
  };

  const handleShare = async () => {
    // Non-sensitive summary only: city, US AQI, and anonymized schedule
    const lines = [
      `BreatheWise AI Daily Plan — ${snapshot.locationName} (${snapshot.aqi} US AQI)`,
      plan.comparison.qualitativeSummary,
      ...plan.items.map(
        (item) =>
          `- ${formatMinuteOfDay(item.suggestedStartMinute)} (${item.suggestedEnvironment}): ${item.original.name} [${item.precautionLevel}]`
      ),
    ];
    const summaryText = lines.join('\n');

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: 'BreatheWise AI Daily Routine',
          text: summaryText,
        });
        setShareStatus('Shared non-sensitive routine summary.');
      } else {
        await navigator.clipboard.writeText(summaryText);
        setShareStatus('Copied non-sensitive summary to clipboard.');
      }
    } catch {
      setShareStatus('Share cancelled.');
    }
    window.setTimeout(() => setShareStatus(null), 3500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personalized Daily Routine Planner"
        description="Transform household activities into pollution-aware schedules with fixed commitment protection and overlap avoidance."
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <TactileButton type="button" variant="default" size="sm" onClick={handleOpenAdd}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Activity</span>
            </TactileButton>
            <TactileButton type="button" variant="outline" size="sm" onClick={handleRegenerate}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Regenerate</span>
            </TactileButton>
            <TactileButton type="button" variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </TactileButton>
            <TactileButton type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print</span>
            </TactileButton>
            <TactileButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleShare()}
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </TactileButton>
          </div>
        }
      />

      {shareStatus ? (
        <div
          role="status"
          className="rounded-xl border bg-secondary/60 px-4 py-2 text-xs font-medium"
        >
          {shareStatus}
        </div>
      ) : null}

      {/* Add / Edit Activity Form */}
      {showAddForm ? (
        <InstrumentCard
          title={editingId ? 'Edit Activity' : 'Add Routine Activity'}
          subtitle="Configure timing, indoor/outdoor environment, flexibility, and household group."
        >
          <form onSubmit={handleSaveActivity} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="act-type">Activity Type</Label>
              <select
                id="act-type"
                value={formState.type}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, type: e.target.value as RoutineActivityType }))
                }
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                {(Object.keys(ROUTINE_TYPE_LABELS) as RoutineActivityType[]).map((key) => (
                  <option key={key} value={key}>
                    {ROUTINE_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-name">Activity Name</Label>
              <Input
                id="act-name"
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                placeholder="e.g. Evening Park Walk"
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-time">Start Time</Label>
              <Input
                id="act-time"
                type="time"
                value={formState.startTime}
                onChange={(e) => setFormState((s) => ({ ...s, startTime: e.target.value }))}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-duration">Duration (min)</Label>
              <Input
                id="act-duration"
                type="number"
                min={10}
                max={480}
                value={formState.durationMinutes}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, durationMinutes: Number(e.target.value) || 30 }))
                }
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-env">Environment</Label>
              <select
                id="act-env"
                value={formState.environment}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    environment: e.target.value as ActivityEnvironment,
                  }))
                }
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="outdoor">Outdoor</option>
                <option value="indoor">Indoor</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-flex">Schedule Flexibility</Label>
              <select
                id="act-flex"
                value={formState.flexibility}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    flexibility: e.target.value as ActivityFlexibility,
                  }))
                }
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="flexible">Flexible</option>
                <option value="fixed">Fixed Commitment</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-intensity">Intensity</Label>
              <select
                id="act-intensity"
                value={formState.intensity}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, intensity: e.target.value as ActivityIntensity }))
                }
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="vigorous">Vigorous</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-member">Household Group</Label>
              <select
                id="act-member"
                value={formState.applicableMember}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    applicableMember: e.target.value as ApplicableHouseholdGroup,
                  }))
                }
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="household">Entire Household</option>
                <option value="children_teens">Children & Teens</option>
                <option value="adults">Adults</option>
                <option value="elderly">Elderly Members</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
              <TactileButton type="submit" variant="default">
                {editingId ? 'Save Changes' : 'Add to Routine'}
              </TactileButton>
              <TactileButton type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </TactileButton>
            </div>
          </form>
        </InstrumentCard>
      ) : null}

      {/* Hourly AQI Strip */}
      <InstrumentCard
        title="24-Hour US AQI Strip"
        subtitle={`Hourly regional forecast for ${snapshot.locationName}`}
      >
        <div
          className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8"
          role="region"
          aria-label="Hourly US AQI forecast strip"
        >
          {snapshot.hourly.slice(0, 24).map((pt) => {
            const cat = classifyAqi(pt.aqi);
            const meta = getAqiMeta(cat);
            return (
              <div
                key={pt.timestamp}
                className="recessed-well flex min-w-[74px] shrink-0 flex-col items-center rounded-xl border px-2 py-2 text-center"
              >
                <span className="tabular-nums text-[11px] text-muted-foreground">
                  {formatHourLabel(pt.timestamp)}
                </span>
                <span className="tabular-nums mt-1 font-mono text-sm font-bold text-foreground">
                  {pt.aqi}
                </span>
                <span
                  className="mt-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                  style={{ borderBottom: `3px solid ${meta.barColor}` }}
                >
                  {meta.label.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      </InstrumentCard>

      {/* Visual Comparison: Original vs. Optimized Routine */}
      <InstrumentCard
        recessed
        title="Original vs. Suggested Routine Comparison"
        subtitle={plan.comparison.qualitativeSummary}
      >
        <div className="space-y-4">
          {plan.comparison.hasQuantitativeForecast &&
          plan.comparison.originalExposureProxyUg !== null &&
          plan.comparison.optimizedExposureProxyUg !== null ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <ImpactCard
                label="Original Routine Exposure Proxy"
                value={`${plan.comparison.originalExposureProxyUg} µg`}
                detail="Modeled inhaled PM2.5 proxy across activities"
              />
              <ImpactCard
                label="Suggested Routine Exposure Proxy"
                value={`${plan.comparison.optimizedExposureProxyUg} µg`}
                detail={`-${plan.comparison.exposureProxyDeltaPercent ?? 0}% modeled particulate proxy`}
              />
              <div className="rounded-xl border border-[hsl(var(--instrument-border))] bg-[hsl(var(--instrument-bg))] p-4">
                <div className="text-xs font-medium text-[hsl(var(--instrument-muted))]">
                  Relative Proxy Reduction
                </div>
                <div className="mt-2">
                  <Progress
                    value={Math.min(100, plan.comparison.exposureProxyDeltaPercent ?? 0)}
                    aria-label="Modeled exposure proxy reduction"
                  />
                </div>
                <p className="mt-2 text-xs text-[hsl(var(--instrument-muted))]">
                  {plan.comparison.disclaimer}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[hsl(var(--instrument-fg))]">
              {plan.comparison.qualitativeSummary} {plan.comparison.disclaimer}
            </p>
          )}
        </div>
      </InstrumentCard>

      {/* Morning / Afternoon / Evening Timeline */}
      {(['morning', 'afternoon', 'evening'] as PeriodKey[]).map((period) => {
        const periodItems = plan.items.filter(
          (item) => getPeriod(item.suggestedStartMinute) === period
        );
        if (periodItems.length === 0) return null;

        return (
          <section key={period} aria-label={PERIOD_TITLES[period]} className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">{PERIOD_TITLES[period]}</h2>
            <div className="space-y-3">
              {periodItems.map((item) => {
                const indexInAll = routineActivities.findIndex((a) => a.id === item.activityId);
                return (
                  <InstrumentCard
                    key={item.activityId}
                    title={item.original.name}
                    subtitle={`${ROUTINE_TYPE_LABELS[item.original.type]} · ${item.original.durationMinutes} min · ${item.original.flexibility} · ${item.original.applicableMember.replace('_', ' ')}`}
                    headerAction={
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={item.priority === 'high' ? 'default' : 'secondary'}>
                          Priority: {item.priority}
                        </Badge>
                        <Badge variant="outline">Precaution: {item.precautionLevel}</Badge>
                      </div>
                    }
                  >
                    <div className="space-y-3 text-sm">
                      {/* Original vs Suggested Pill */}
                      <div className="recessed-well flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs">
                        <span className="font-medium text-muted-foreground">
                          Original: {formatMinuteOfDay(item.original.startMinute)} (
                          {item.original.environment}
                          {item.originalHourAqi !== null ? `, ~${item.originalHourAqi} AQI` : ''})
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span className="font-semibold text-foreground">
                          Suggested: {formatMinuteOfDay(item.suggestedStartMinute)} (
                          {item.suggestedEnvironment}
                          {item.suggestedHourAqi !== null ? `, ~${item.suggestedHourAqi} AQI` : ''})
                        </span>
                      </div>

                      <p className="text-foreground">{item.changeReason}</p>
                      <p className="text-xs text-muted-foreground">
                        <strong>Precaution:</strong> {item.precautionNote}
                      </p>

                      {item.unhealthyWarning ? (
                        <p className="rounded-lg border border-amber-400/60 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
                          {item.unhealthyWarning}
                        </p>
                      ) : null}

                      {/* Controls: Accept/Reject + Accessible Reorder + Edit/Delete */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 print:hidden">
                        <div className="flex flex-wrap gap-2">
                          <TactileButton
                            type="button"
                            size="sm"
                            active={item.decision === 'accepted'}
                            onClick={() => handleDecision(item.activityId, 'accepted')}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Accept</span>
                          </TactileButton>
                          <TactileButton
                            type="button"
                            size="sm"
                            active={item.decision === 'rejected'}
                            onClick={() => handleDecision(item.activityId, 'rejected')}
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reject</span>
                          </TactileButton>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <TactileButton
                            type="button"
                            size="icon"
                            variant="outline"
                            disabled={indexInAll <= 0}
                            onClick={() => handleMove(indexInAll, -1)}
                            aria-label={`Move ${item.original.name} up`}
                          >
                            <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          </TactileButton>
                          <TactileButton
                            type="button"
                            size="icon"
                            variant="outline"
                            disabled={indexInAll < 0 || indexInAll >= routineActivities.length - 1}
                            onClick={() => handleMove(indexInAll, 1)}
                            aria-label={`Move ${item.original.name} down`}
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          </TactileButton>
                          <TactileButton
                            type="button"
                            size="icon"
                            variant="outline"
                            onClick={() => handleOpenEdit(item.original)}
                            aria-label={`Edit ${item.original.name}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </TactileButton>
                          <TactileButton
                            type="button"
                            size="icon"
                            variant="outline"
                            onClick={() => handleDelete(item.activityId)}
                            aria-label={`Delete ${item.original.name}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                          </TactileButton>
                        </div>
                      </div>
                    </div>
                  </InstrumentCard>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
