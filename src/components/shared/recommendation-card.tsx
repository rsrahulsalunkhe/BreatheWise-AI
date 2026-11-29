import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { TactileButton } from '@/components/ui/tactile-button';
import type { AssistantActionCard } from '@/types/assistant';

const PRIORITY_LABEL: Record<AssistantActionCard['priority'], string> = {
  critical: 'High Priority',
  recommended: 'Recommended',
  optional: 'Community Action',
};

export function RecommendationCard({ action }: { action: AssistantActionCard }) {
  return (
    <article className="ceramic-panel flex flex-col justify-between rounded-2xl border p-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={action.priority === 'critical' ? 'default' : 'secondary'}>
            {PRIORITY_LABEL[action.priority]}
          </Badge>
          <span className="text-xs font-medium capitalize text-muted-foreground">
            {action.category}
          </span>
        </div>

        <h3 className="text-base font-semibold leading-snug text-foreground">{action.title}</h3>
        <p className="text-sm text-muted-foreground">{action.directImpact}</p>

        <div className="space-y-1.5 pt-1">
          {action.impactDimensions.map((dim) => (
            <div
              key={dim.metric}
              className="recessed-well flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs"
            >
              <span className="font-medium text-foreground">{dim.metric}</span>
              <span className="tabular-nums font-mono font-bold text-primary">{dim.delta}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-2">
        <TactileButton
          variant="outline"
          size="sm"
          asChild
          className="h-auto w-full justify-between whitespace-normal py-2 text-left"
        >
          <Link to={action.targetRoute}>
            <span>Open action planner</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </TactileButton>
      </div>
    </article>
  );
}
