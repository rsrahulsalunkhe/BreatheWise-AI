import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export interface TactileSwitchProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}

export function TactileSwitch({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  className,
}: TactileSwitchProps) {
  return (
    <div
      className={cn(
        'flex min-h-[52px] items-center justify-between gap-4 rounded-xl border bg-card/80 px-4 py-3',
        className
      )}
    >
      <div className="space-y-0.5">
        <Label htmlFor={id} className="cursor-pointer text-sm font-semibold text-foreground">
          {label}
        </Label>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
