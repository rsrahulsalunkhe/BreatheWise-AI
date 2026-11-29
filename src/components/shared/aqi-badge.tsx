import { getAqiMeta } from '@/domain/air-quality/aqi';
import { cn } from '@/lib/utils';
import type { AqiCategory } from '@/types/air-quality';

export function AqiBadge({
  aqi,
  category,
  compactOnMobile = false,
  className,
}: {
  aqi: number;
  category: AqiCategory;
  compactOnMobile?: boolean;
  className?: string;
}) {
  const meta = getAqiMeta(category);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
        meta.badgeClass,
        className
      )}
    >
      <span className="whitespace-nowrap font-mono font-bold">{aqi} AQI</span>
      <span aria-hidden="true" className={compactOnMobile ? 'hidden sm:inline' : undefined}>
        ·
      </span>
      <span className={compactOnMobile ? 'sr-only sm:not-sr-only' : undefined}>{meta.label}</span>
    </span>
  );
}
