import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Circle, ExternalLink, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { TactileButton } from '@/components/ui/tactile-button';
import { ENVIRONMENTAL_AUTHORITIES } from '@/data/knowledge-base/smog-guidance';
import { getAqiMeta } from '@/domain/air-quality/aqi';
import { safeExternalHttpsUrl } from '@/lib/url-safety';
import type { AirQualitySnapshot } from '@/types/air-quality';

const ALERT_CHECKLIST = [
  'Close exterior windows and doors during morning and evening smog peaks.',
  'Pause indoor smoke sources (incense, candles, indoor smoking) and run kitchen exhaust while cooking.',
  'Use a well-fitted N95/KN95/FFP2 respirator if outdoor travel is unavoidable.',
  'Check on children, older adults, and sensitive household members.',
];

export function SmogAlertPanel({
  snapshot,
  isStale,
}: {
  snapshot: AirQualitySnapshot;
  isStale: boolean;
}) {
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const isVeryUnhealthyOrHazardous = snapshot.aqi >= 201;

  if (!isVeryUnhealthyOrHazardous && !isStale) {
    return null;
  }

  const aqiMeta = getAqiMeta(snapshot.category);
  const retrievedFormatted = new Date(snapshot.updatedAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const officialIds = ['WHO-AQG-2021', 'EPA-AQI-GUIDE', 'CPCB-INDIA', 'CDC-NIOSH-RESPIRATOR'];

  return (
    <section
      role="alert"
      aria-label="Smog Alert Mode"
      className="rounded-2xl border-2 border-red-500/80 bg-red-50 p-5 text-red-950 shadow-md dark:border-red-700 dark:bg-red-950/70 dark:text-red-50"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">
                Smog Alert Mode: {snapshot.aqi} US AQI ({aqiMeta.label})
              </h2>
              {isStale ? (
                <Badge className="bg-destructive text-destructive-foreground">
                  Stale Data — Unverified
                </Badge>
              ) : null}
            </div>
            <p className="text-xs">
              Source:{' '}
              <strong>
                {snapshot.source === 'live-open-meteo' ? 'Open-Meteo Model' : 'Demo Scenario'}
              </strong>{' '}
              · Timestamp: <strong>{retrievedFormatted}</strong>
            </p>
            {isStale ? (
              <p className="text-xs font-semibold">
                Current conditions cannot be verified because this forecast data is stale. Apply
                precautions conservatively until fresh readings load.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2 rounded-xl border border-red-300/80 bg-white/75 p-4 text-xs dark:border-red-800 dark:bg-black/25">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Immediate Precaution Checklist</span>
          </div>
          <ul className="space-y-1.5">
            {ALERT_CHECKLIST.map((step, idx) => {
              const done = Boolean(checkedSteps[idx]);
              return (
                <li key={step}>
                  <TactileButton
                    type="button"
                    size="sm"
                    variant="ghost"
                    active={done}
                    onClick={() => setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className="h-auto w-full justify-start whitespace-normal py-1.5 text-left text-xs font-normal"
                  >
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{step}</span>
                  </TactileButton>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-2 rounded-xl border border-red-300/80 bg-white/75 p-4 text-xs dark:border-red-800 dark:bg-black/25">
          <div>
            <strong>Sensitive Household Guidance:</strong> Keep children, older adults, and
            sensitive members indoors; move all vigorous exercise indoors.
          </div>
          <div>
            <strong>Unavoidable Outdoor Travel:</strong> Use enclosed transit or carpools with cabin
            air recirculating, wear a fitted N95/FFP2 respirator, and shorten wait times.
          </div>
          <div>
            <strong>Routine &amp; Indoor Reduction:</strong> Postpone non-essential errands, avoid
            incense/candles, and run kitchen exhaust while cooking.
          </div>
          <div className="pt-1">
            <strong>Official Guidance: </strong>
            <span className="inline-flex flex-wrap gap-2">
              {officialIds.map((id) => {
                const src = ENVIRONMENTAL_AUTHORITIES[id];
                const safeUrl = src ? safeExternalHttpsUrl(src.url) : null;
                if (!src || !safeUrl) return null;
                return (
                  <a
                    key={id}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold underline"
                  >
                    {src.authority}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                );
              })}
            </span>
          </div>
          <p className="text-[11px] opacity-85">
            Note: BreatheWise AI provides informational guidance only and does not issue official
            school closures, traffic restrictions, or government emergency declarations.
          </p>
        </div>
      </div>
    </section>
  );
}
