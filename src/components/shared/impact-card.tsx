import { cn } from '@/lib/utils';

export interface ImpactCardProps {
  label: string;
  value: string;
  detail?: string;
  highlight?: boolean;
  className?: string;
}

export function ImpactCard({
  label,
  value,
  detail,
  highlight = false,
  className,
}: ImpactCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border p-4',
        highlight ? 'recessed-display' : 'ceramic-panel',
        className
      )}
    >
      <div
        className={cn(
          'text-xs font-medium',
          highlight ? 'text-[hsl(var(--instrument-muted))]' : 'text-muted-foreground'
        )}
      >
        {label}
      </div>
      <div
        className={cn(
          'tabular-nums mt-1 font-mono text-2xl font-bold tracking-tight',
          highlight ? 'text-[hsl(var(--instrument-fg))]' : 'text-foreground'
        )}
      >
        {value}
      </div>
      {detail ? (
        <p
          className={cn(
            'mt-1 text-xs',
            highlight ? 'text-[hsl(var(--instrument-muted))]' : 'text-muted-foreground'
          )}
        >
          {detail}
        </p>
      ) : null}
    </div>
  );
}
