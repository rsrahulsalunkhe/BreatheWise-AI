import { Bot, ExternalLink, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { TactileButton } from '@/components/ui/tactile-button';
import { ENVIRONMENTAL_AUTHORITIES } from '@/data/knowledge-base/smog-guidance';
import { safeExternalHttpsUrl } from '@/lib/url-safety';
import type { AssistantMessage as AssistantMessageType } from '@/types/assistant';
import { cn } from '@/lib/utils';

export function AssistantMessage({
  message,
  onSelectFollowUp,
}: {
  message: AssistantMessageType;
  onSelectFollowUp?: (question: string) => void;
}) {
  if (message.role === 'user') {
    return (
      <article className="rounded-2xl border border-primary/40 bg-secondary/50 p-5">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
          <User className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>You</span>
        </div>
        <p className="whitespace-pre-wrap text-base leading-relaxed text-foreground">
          {message.content}
        </p>
      </article>
    );
  }

  const { structured } = message;

  return (
    <article className="ceramic-panel rounded-2xl border p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>BreatheWise Assistant</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="default">{structured.priority}</Badge>
          <Badge variant="secondary">
            {message.fallbackUsed ? `${message.providerLabel} (Fallback)` : message.providerLabel}
          </Badge>
        </div>
      </div>

      {/* Summary */}
      <p className="text-base leading-relaxed text-foreground">{structured.summary}</p>

      {/* Recommended Actions + Explanations */}
      <div className="mt-4 space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Recommended Actions
        </h3>
        <div className="grid gap-3">
          {structured.recommendedActions.map((item) => (
            <div key={item.title} className="recessed-well rounded-xl border p-3.5 text-sm">
              <div className="font-semibold text-foreground">{item.title}</div>
              <p className="mt-1 text-foreground">{item.action}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.explanation}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Expected Benefit & Alternatives */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-background/60 p-3 text-xs">
          <div className="font-semibold text-foreground">Expected Benefit</div>
          <p className="mt-1 text-muted-foreground">{structured.expectedBenefit}</p>
        </div>
        {structured.alternatives.length > 0 ? (
          <div className="rounded-xl border bg-background/60 p-3 text-xs">
            <div className="font-semibold text-foreground">Practical Alternatives</div>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
              {structured.alternatives.map((alt) => (
                <li key={alt}>{alt}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Limitations */}
      <div className="mt-3 rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
        <strong className="text-foreground">Limitations:</strong> {structured.limitations.join(' ')}
      </div>

      {/* Authority Source References */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">Verified Sources:</span>
        {structured.sourceIds.map((srcId) => {
          const source = ENVIRONMENTAL_AUTHORITIES[srcId];
          const safeUrl = source ? safeExternalHttpsUrl(source.url) : null;
          if (!source || !safeUrl) return null;
          return (
            <a
              key={srcId}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
            >
              {source.authority}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          );
        })}
      </div>

      {/* Suggested Follow-Up Questions */}
      {structured.followUpQuestions.length > 0 && onSelectFollowUp ? (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3">
          {structured.followUpQuestions.map((followUp) => (
            <TactileButton
              key={followUp}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onSelectFollowUp(followUp)}
              className={cn('h-auto min-h-[36px] whitespace-normal py-1.5 text-left text-xs')}
            >
              {followUp}
            </TactileButton>
          ))}
        </div>
      ) : null}
    </article>
  );
}
