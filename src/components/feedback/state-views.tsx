import { AlertCircle, CloudOff, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function LoadingSkeleton({
  label = 'Calibrating air quality instruments...',
}: {
  label?: string;
}) {
  return (
    <div className="space-y-5" role="status" aria-live="polite" aria-label={label}>
      <div className="ceramic-panel rounded-2xl border p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((slot) => (
            <div key={slot} className="recessed-well h-24 rounded-xl border" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LoadingState({ label }: { label?: string }) {
  return <LoadingSkeleton {...(label ? { label } : {})} />;
}

export function ErrorState({
  title = 'Unable to load instrument data',
  description = 'Please check your connection or switch to Offline Demo Mode in Settings.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-destructive/40" role="alert">
      <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <AlertCircle className="h-8 w-8 text-destructive" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
        {actionLabel && onAction ? (
          <Button size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function OfflineBanner({
  isOffline,
  isDemoMode,
}: {
  isOffline: boolean;
  isDemoMode: boolean;
}) {
  if (!isOffline && !isDemoMode) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 rounded-xl border border-amber-400/70 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100"
    >
      <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {isOffline
          ? 'Offline detected — running full BreatheWise AI demo fixtures & local reasoning engine.'
          : 'Offline Demo Mode active — using deterministic winter smog fixtures (zero network calls).'}
      </span>
    </div>
  );
}
