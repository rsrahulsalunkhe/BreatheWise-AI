import { useState } from 'react';
import { Bookmark, CheckCircle2, Circle, Copy, Printer, Share2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { TactileButton } from '@/components/ui/tactile-button';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { ImpactCard } from '@/components/shared/impact-card';
import { useAppState } from '@/app/providers/app-state-context';
import { cn } from '@/lib/utils';

export default function CommunityPage() {
  const {
    communityActions,
    neighborhoodPlan,
    toggleCommunitySaved,
    toggleCommunityCompleted,
    updateNeighborhoodPlan,
  } = useAppState();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const savedCount = communityActions.filter((item) => item.saved).length;
  const completedCount = communityActions.filter((item) => item.completed).length;

  const showTempStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleCopyMessage = async (title: string, message: string) => {
    try {
      await navigator.clipboard.writeText(`${title}: ${message}`);
      showTempStatus(`Copied educational message for "${title}".`);
    } catch {
      showTempStatus('Clipboard access is unavailable in this browser.');
    }
  };

  const handleShareSummary = async () => {
    const savedTitles = communityActions.filter((a) => a.saved).map((a) => `- ${a.title}`);
    const completedTitles = communityActions
      .filter((a) => a.completed)
      .map((a) => `- [Completed] ${a.title}`);

    const lines = [
      'BreatheWise AI — Anonymized Community Action Summary (Locally Tracked)',
      `Saved actions: ${savedCount} · Completed personal commitments: ${completedCount}`,
      ...savedTitles,
      ...completedTitles,
      neighborhoodPlan.trim() ? `Action Plan: ${neighborhoodPlan.trim()}` : '',
    ].filter(Boolean);

    const text = lines.join('\n');
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'BreatheWise Community Action Summary', text });
        showTempStatus('Shared anonymized action summary.');
      } else {
        await navigator.clipboard.writeText(text);
        showTempStatus('Copied anonymized action summary to clipboard.');
      }
    } catch {
      showTempStatus('Share cancelled.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Community Action Hub"
        description="Practical family and neighborhood actions for cleaner winter air. All progress is locally tracked in your browser."
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <TactileButton type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Awareness Card</span>
            </TactileButton>
            <TactileButton
              type="button"
              variant="default"
              size="sm"
              onClick={() => void handleShareSummary()}
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share Summary</span>
            </TactileButton>
          </div>
        }
      />

      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border bg-secondary/60 px-4 py-2 text-xs font-medium"
        >
          {statusMessage}
        </div>
      ) : null}

      {/* Locally Tracked Progress Summary (Zero Fabricated Counts) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <ImpactCard
          highlight
          label="Saved Actions (Locally Tracked)"
          value={String(savedCount)}
          detail="Bookmarked on this device only."
        />
        <ImpactCard
          label="Completed Commitments (Locally Tracked)"
          value={`${completedCount} / ${communityActions.length}`}
          detail="Personal commitments tracked in browser storage."
        />
        <ImpactCard
          label="Backend / Leaderboard"
          value="Local-Only"
          detail="No fabricated neighbor counts or public tracking."
        />
      </div>

      {/* Household / Neighbourhood Action Plan */}
      <InstrumentCard
        title="Household or Neighbourhood Action Plan"
        subtitle="Draft a practical local plan (e.g. school carpool partners, no-idling reminders, elderly check-ins)."
      >
        <div className="space-y-2">
          <Label htmlFor="neighborhood-plan-input" className="sr-only">
            Household or neighbourhood action plan notes
          </Label>
          <textarea
            id="neighborhood-plan-input"
            rows={3}
            maxLength={1000}
            value={neighborhoodPlan}
            onChange={(e) => updateNeighborhoodPlan(e.target.value)}
            placeholder="Write your local coordination notes here (saved only on your device)..."
            className="w-full rounded-xl border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="text-right text-xs text-muted-foreground tabular-nums">
            {neighborhoodPlan.length}/1000 characters · Saved locally
          </div>
        </div>
      </InstrumentCard>

      {/* 8 Practical Community Action Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {communityActions.map((item) => (
          <InstrumentCard
            key={item.id}
            title={item.title}
            subtitle={item.description}
            className={cn(item.completed && 'border-primary/60 bg-secondary/40')}
            headerAction={
              <Badge variant={item.completed ? 'default' : 'secondary'}>
                {item.completed ? 'Completed (Local)' : 'Locally Tracked'}
              </Badge>
            }
          >
            <div className="space-y-3 text-sm">
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground">How to apply: </strong>
                {item.practicalSteps}
              </p>

              <div className="recessed-well rounded-xl border p-3 text-xs text-muted-foreground">
                <strong className="text-foreground">Shareable awareness message: </strong>
                <span>{item.educationalMessage}</span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1 print:hidden">
                <TactileButton
                  type="button"
                  size="sm"
                  active={item.saved}
                  onClick={() => toggleCommunitySaved(item.id)}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.saved ? 'Saved' : 'Save'}</span>
                </TactileButton>

                <TactileButton
                  type="button"
                  size="sm"
                  active={item.completed}
                  onClick={() => toggleCommunityCompleted(item.id)}
                >
                  {item.completed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Completed</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Complete</span>
                    </>
                  )}
                </TactileButton>

                <TactileButton
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCopyMessage(item.title, item.educationalMessage)}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Message</span>
                </TactileButton>
              </div>
            </div>
          </InstrumentCard>
        ))}
      </div>
    </div>
  );
}
