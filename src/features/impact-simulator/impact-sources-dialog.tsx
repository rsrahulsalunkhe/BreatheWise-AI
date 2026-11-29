import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, X } from 'lucide-react';
import { TactileButton } from '@/components/ui/tactile-button';
import { EMISSION_FACTORS, EMISSION_FACTORS_VERSION } from '@/data/knowledge-base/emission-factors';
import type { CommuteMode } from '@/types/family';

const ALL_MODES = Object.keys(EMISSION_FACTORS) as CommuteMode[];

export function ImpactSourcesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <TactileButton type="button" variant="outline" size="sm">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Sources &amp; Assumptions</span>
        </TactileButton>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content className="ceramic-panel fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[92vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border p-6 shadow-xl focus:outline-none">
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold">
              Emission Factors &amp; Methodology (v{EMISSION_FACTORS_VERSION})
            </Dialog.Title>
            <Dialog.Close asChild>
              <TactileButton variant="ghost" size="icon" aria-label="Close sources dialog">
                <X className="h-4 w-4" aria-hidden="true" />
              </TactileButton>
            </Dialog.Close>
          </div>
          <div className="space-y-3 text-xs">
            {ALL_MODES.map((m) => {
              const f = EMISSION_FACTORS[m];
              return (
                <div key={m} className="recessed-well rounded-xl border p-3">
                  <div className="font-semibold text-foreground">
                    {f.label} ({f.units} · {f.applicableYear})
                  </div>
                  <div className="mt-0.5 text-muted-foreground">
                    Tailpipe: {f.directTailpipeKgPerUnit} · Upstream/Lifecycle:{' '}
                    {f.upstreamLifecycleKgPerUnit} · Geography: {f.geography}
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    Source: {f.source}. {f.assumptions}
                  </div>
                </div>
              );
            })}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
