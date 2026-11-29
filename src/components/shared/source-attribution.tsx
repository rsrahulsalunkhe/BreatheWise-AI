import { Database } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SourceAttribution({
  source,
  citations,
  className,
}: {
  source: string;
  citations?: string[];
  className?: string;
}) {
  return (
    <div
      className={cn('flex flex-wrap items-center gap-2 text-xs text-muted-foreground', className)}
    >
      <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-2 py-0.5 font-medium text-foreground">
        <Database className="h-3 w-3 text-primary" aria-hidden="true" />
        <span>{source}</span>
      </span>
      {citations && citations.length > 0 ? <span>Sources: {citations.join(' · ')}</span> : null}
    </div>
  );
}
