import { forwardRef } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface TactileButtonProps extends ButtonProps {
  active?: boolean;
}

export const TactileButton = forwardRef<HTMLButtonElement, TactileButtonProps>(
  ({ className, active = false, variant = 'outline', ...props }, ref) => (
    <Button
      ref={ref}
      variant={active ? 'default' : variant}
      aria-pressed={active || undefined}
      className={cn(active && 'ring-1 ring-primary/30', className)}
      {...props}
    />
  )
);
TactileButton.displayName = 'TactileButton';
