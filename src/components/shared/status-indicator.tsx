import { cn } from '@/lib/utils';

export type StatusTone = 'good' | 'warning' | 'alert' | 'neutral';

const TONE_DOT: Record<StatusTone, string> = {
  good: 'bg-emerald-600 dark:bg-emerald-400',
  warning: 'bg-amber-600 dark:bg-amber-400',
  alert: 'bg-red-600 dark:bg-red-400',
  neutral: 'bg-slate-500 dark:bg-slate-400',
};

export function StatusIndicator({
  label,
  tone = 'neutral',
  className,
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-foreground shadow-sm',
        className
      )}
    >
      <span
        className={cn('h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-border/60', TONE_DOT[tone])}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
