import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface InstrumentCardProps {
  title?: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
  recessed?: boolean;
}

export function InstrumentCard({
  title,
  subtitle,
  headerAction,
  children,
  className,
  recessed = false,
}: InstrumentCardProps) {
  return (
    <section
      className={cn(
        'rounded-2xl border p-5 transition-colors duration-200',
        recessed ? 'recessed-display' : 'ceramic-panel',
        className
      )}
    >
      {title || subtitle || headerAction ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            {title ? (
              <h2
                className={cn(
                  'text-base font-semibold tracking-tight',
                  recessed ? 'text-[hsl(var(--instrument-fg))]' : 'text-foreground'
                )}
              >
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p
                className={cn(
                  'text-sm',
                  recessed ? 'text-[hsl(var(--instrument-muted))]' : 'text-muted-foreground'
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
          {headerAction ? <div className="min-w-0 max-w-full">{headerAction}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
