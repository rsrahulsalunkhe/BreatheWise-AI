import { clamp, cn } from '@/lib/utils';

export interface PollutantMeterProps {
  label: string;
  value: number;
  unit: string;
  maxScale: number;
  whoGuideline?: number;
  description: string;
  className?: string;
}

export function PollutantMeter({
  label,
  value,
  unit,
  maxScale,
  whoGuideline,
  description,
  className,
}: PollutantMeterProps) {
  const fillPercent = clamp((value / Math.max(maxScale, 1)) * 100, 4, 100);
  const guidelinePercent =
    whoGuideline !== undefined ? clamp((whoGuideline / Math.max(maxScale, 1)) * 100, 0, 100) : null;
  const isAboveGuideline = whoGuideline !== undefined && value > whoGuideline;

  return (
    <div className={cn('rounded-xl border bg-card/80 p-3.5', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        <span className="tabular-nums font-mono text-base font-bold text-foreground">
          {value} <span className="text-xs font-normal text-muted-foreground">{unit}</span>
        </span>
      </div>

      <div
        className="recessed-well relative mt-2.5 h-3 w-full overflow-hidden rounded-full border border-border/70"
        role="progressbar"
        aria-label={`${label} level`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={maxScale}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-200',
            isAboveGuideline ? 'bg-amber-600 dark:bg-amber-400' : 'bg-primary'
          )}
          style={{ width: `${fillPercent}%` }}
        />
        {guidelinePercent !== null ? (
          <div
            className="absolute bottom-0 top-0 w-0.5 bg-foreground/70"
            style={{ left: `${guidelinePercent}%` }}
            title={`WHO reference: ${whoGuideline} ${unit}`}
          />
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{description}</span>
        {whoGuideline !== undefined ? (
          <span className="tabular-nums font-medium">
            {isAboveGuideline ? 'Above' : 'Within'} WHO ({whoGuideline})
          </span>
        ) : null}
      </div>
    </div>
  );
}
