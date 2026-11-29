import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function FreshnessIndicator({
  updatedAt,
  isFetching = false,
  onRefresh,
  className,
}: {
  updatedAt: string;
  isFetching?: boolean;
  onRefresh?: () => void;
  className?: string;
}) {
  const date = new Date(updatedAt);
  const formattedTime = Number.isNaN(date.getTime())
    ? 'Just now'
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={cn('inline-flex items-center gap-2 text-xs text-muted-foreground', className)}>
      <span className="tabular-nums">Updated {formattedTime}</span>
      {onRefresh ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-9 w-9 rounded-full"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label="Refresh air quality readings"
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')}
            aria-hidden="true"
          />
        </Button>
      ) : null}
    </div>
  );
}
