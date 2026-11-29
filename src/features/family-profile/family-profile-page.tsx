import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TactileButton } from '@/components/ui/tactile-button';
import { TactileSwitch } from '@/components/ui/tactile-switch';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { useAppState } from '@/app/providers/app-state-context';
import { DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import { FamilyProfileSchema } from '@/services/storage/local-storage';
import type { FamilyProfile } from '@/types/family';

export default function FamilyProfilePage() {
  const { profile, updateProfile } = useAppState();
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FamilyProfile>({
    resolver: zodResolver(FamilyProfileSchema),
    defaultValues: profile,
  });

  const childrenCount = watch('composition.childrenAndTeens');
  const adultsCount = watch('composition.adults');
  const elderlyCount = watch('composition.elderlyMembers');
  const hasHepa = watch('home.hasHepaPurifier');
  const persistOrdinary = watch('persistOrdinaryPreferences');

  const computedSize = Math.max(1, (childrenCount || 0) + (adultsCount || 0) + (elderlyCount || 0));

  const onSubmit = (data: FamilyProfile) => {
    const normalized: FamilyProfile = {
      ...data,
      householdSize: Math.max(
        1,
        data.composition.childrenAndTeens +
          data.composition.adults +
          data.composition.elderlyMembers
      ),
    };
    updateProfile(normalized);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleResetProfile = () => {
    reset(DEFAULT_FAMILY_PROFILE);
    updateProfile(DEFAULT_FAMILY_PROFILE);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Household Profile & Privacy"
        description="Configure household composition, schedules, transport, and budget. No names, medical diagnoses, addresses, or dates of birth are collected."
      />

      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-6">
        {/* Privacy & Consent Card */}
        <InstrumentCard
          recessed
          title="Privacy & Consent Controls"
          subtitle="Sensitive preferences remain in session memory only; ordinary preferences persist only with your explicit consent."
          headerAction={
            <Lock className="h-5 w-5 text-[hsl(var(--instrument-fg))]" aria-hidden="true" />
          }
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sensitivity-pref" className="text-[hsl(var(--instrument-fg))]">
                Optional Higher-Sensitivity Preference (Session Memory Only)
              </Label>
              <select
                id="sensitivity-pref"
                {...register('higherSensitivityPreference')}
                className="flex min-h-[44px] w-full rounded-xl border border-[hsl(var(--instrument-border))] bg-[hsl(var(--instrument-bg))] px-3 py-2 text-sm text-[hsl(var(--instrument-fg))]"
              >
                <option value="none">Standard (No extra sensitivity preference)</option>
                <option value="moderate">Moderate (Prefer extra precaution)</option>
                <option value="high">High (Prioritize maximum precaution)</option>
              </select>
              <p className="text-xs text-[hsl(var(--instrument-muted))]">
                Never stored in localStorage. Automatically resets when your browser session ends.
              </p>
            </div>

            <TactileSwitch
              id="consent-persist"
              label="Save ordinary preferences in browser storage"
              description="When off, household size, schedules, and commute mode stay in session memory only."
              checked={persistOrdinary}
              onCheckedChange={(checked) => setValue('persistOrdinaryPreferences', checked)}
              className="bg-card text-foreground"
            />
          </div>
        </InstrumentCard>

        {/* Household Composition */}
        <InstrumentCard
          title="Household Composition"
          subtitle={`Total household size: ${computedSize} member(s)`}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="children-count">Children & Teens</Label>
              <Input
                id="children-count"
                type="number"
                min={0}
                max={15}
                {...register('composition.childrenAndTeens', { valueAsNumber: true })}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="adults-count">Adults</Label>
              <Input
                id="adults-count"
                type="number"
                min={0}
                max={15}
                {...register('composition.adults', { valueAsNumber: true })}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="elderly-count">Elderly Members</Label>
              <Input
                id="elderly-count"
                type="number"
                min={0}
                max={15}
                {...register('composition.elderlyMembers', { valueAsNumber: true })}
                className="min-h-[44px]"
              />
            </div>
          </div>
          {errors.composition ? (
            <p className="mt-2 text-xs text-destructive">Please enter valid household counts.</p>
          ) : null}
        </InstrumentCard>

        {/* Schedules & Exercise */}
        <InstrumentCard
          title="Schedules, Flexibility & Exercise"
          subtitle="Helps distinguish rigid bell/office hours from flexible routines."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="school-schedule">School Schedule</Label>
              <select
                id="school-schedule"
                {...register('schedules.schoolSchedule')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="rigid_morning">Rigid Morning Bell Schedule</option>
                <option value="flexible">Flexible / Hybrid</option>
                <option value="none">No School Commute</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="office-schedule">Office Schedule</Label>
              <select
                id="office-schedule"
                {...register('schedules.officeSchedule')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="rigid_peak">Rigid Peak Hours</option>
                <option value="flexible_hours">Flexible Arrival Hours</option>
                <option value="remote_only">Remote Only</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="wfh-flex">Work-From-Home Flexibility</Label>
              <select
                id="wfh-flex"
                {...register('schedules.workFromHomeFlexibility')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="none">None (On-site required)</option>
                <option value="hybrid_1_2_days">Hybrid (1–2 days/week)</option>
                <option value="full_remote">Full Remote Flexibility</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferred-time">Preferred Activity Time</Label>
              <select
                id="preferred-time"
                {...register('schedules.preferredActivityTime')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="early_morning">Early Morning</option>
                <option value="midday">Midday / Afternoon</option>
                <option value="evening">Evening</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="exercise-pref">Outdoor Exercise Preference</Label>
              <select
                id="exercise-pref"
                {...register('outdoorExercisePreference')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="none">None / Indoors Only</option>
                <option value="light_walk">Light Walking</option>
                <option value="vigorous_run_cycle">Vigorous Running / Cycling</option>
              </select>
            </div>
          </div>
        </InstrumentCard>

        {/* Transport, Home & Budget */}
        <InstrumentCard
          title="Transportation, Home & Budget"
          subtitle="Ensures recommendations never assume you can purchase equipment."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="commute-mode">Usual Transportation Mode</Label>
              <select
                id="commute-mode"
                {...register('commute.primaryMode')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="car_petrol">Petrol Car</option>
                <option value="car_diesel">Diesel Car</option>
                <option value="car_ev">Electric Car</option>
                <option value="motorcycle">Motorcycle / Scooter</option>
                <option value="carpool">Carpool (Shared Car)</option>
                <option value="bus_diesel">City Bus</option>
                <option value="metro_rail">Metro / Electric Train</option>
                <option value="bicycle">Bicycle</option>
                <option value="walk">Walking</option>
                <option value="remote">Work From Home</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="commute-km">Approximate One-Way Distance (km)</Label>
              <Input
                id="commute-km"
                type="number"
                min={0}
                max={200}
                {...register('commute.oneWayDistanceKm', { valueAsNumber: true })}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cookingFuel">Cooking Fuel / Method</Label>
              <select
                id="cookingFuel"
                {...register('home.cookingFuel')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="electric_induction">Electric / Induction</option>
                <option value="gas">Natural Gas / LPG</option>
                <option value="solid_fuel">Solid Fuel / Biomass</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget-pref">Budget Preference</Label>
              <select
                id="budget-pref"
                {...register('budgetPreference')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="constrained">Zero-Cost / Budget Constrained</option>
                <option value="moderate">Moderate</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="windowSealing">Window & Door Sealing</Label>
              <select
                id="windowSealing"
                {...register('home.windowSealing')}
                className="flex min-h-[44px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="poor">Poor (Drafty)</option>
                <option value="average">Average</option>
                <option value="tight">Tight (Weather-stripped)</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="purifierCount">Existing HEPA Purifiers</Label>
              <Input
                id="purifierCount"
                type="number"
                min={0}
                max={12}
                {...register('home.purifierCount', { valueAsNumber: true })}
                className="min-h-[44px]"
              />
            </div>

            <div className="sm:col-span-2">
              <TactileSwitch
                id="hasHepa"
                label="Air Purifier Available in Home"
                checked={hasHepa}
                onCheckedChange={(checked) => setValue('home.hasHepaPurifier', checked)}
              />
            </div>
          </div>
        </InstrumentCard>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <TactileButton type="submit" variant="default">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Apply Household Profile</span>
            </TactileButton>
            <TactileButton type="button" variant="outline" onClick={handleResetProfile}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Profile</span>
            </TactileButton>
          </div>

          {savedNotice ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {persistOrdinary
                  ? 'Ordinary preferences saved; sensitive preference kept in session memory.'
                  : 'Profile updated in session memory only.'}
              </span>
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
