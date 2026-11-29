import { getAqiMeta } from '@/domain/air-quality/aqi';
import { clamp, cn } from '@/lib/utils';
import type { AqiCategory } from '@/types/air-quality';

export interface AQIGaugeProps {
  aqi: number;
  category: AqiCategory;
  locationName: string;
  dominantPollutant: string;
  className?: string;
}

const GAUGE_TICKS = [0, 50, 100, 150, 200, 300, 400];

export function AQIGauge({
  aqi,
  category,
  locationName,
  dominantPollutant,
  className,
}: AQIGaugeProps) {
  const meta = getAqiMeta(category);
  const clampedAqi = clamp(aqi, 0, 400);
  // Map 0..400 AQI onto -120deg..+120deg
  const needleAngle = -120 + (clampedAqi / 400) * 240;

  return (
    <div
      className={cn(
        'recessed-display flex flex-col items-center justify-between rounded-2xl p-5',
        className
      )}
      role="img"
      aria-label={`Analog air quality gauge for ${locationName}: ${aqi} US AQI, ${meta.label}. Dominant pollutant: ${dominantPollutant.toUpperCase()}.`}
    >
      <div className="flex w-full items-center justify-between text-xs text-[hsl(var(--instrument-muted))]">
        <span className="font-medium tracking-wide">US AQI Monitor</span>
        <span className="tabular-nums font-mono uppercase">{dominantPollutant}</span>
      </div>

      <div className="relative my-2 w-full max-w-[230px]">
        <svg viewBox="0 0 220 155" className="w-full overflow-visible" aria-hidden="true">
          {/* Outer track arc (-120deg to +120deg, center 110,115, r=82) */}
          <path
            d="M 39 156 A 82 82 0 1 1 181 156"
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Active severity arc */}
          <path
            d="M 39 156 A 82 82 0 1 1 181 156"
            fill="none"
            stroke={meta.barColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="343"
            strokeDashoffset={343 - (clampedAqi / 400) * 343}
            className="transition-[stroke-dashoffset,stroke] duration-200 ease-out"
          />

          {/* Calibrated tick marks */}
          {GAUGE_TICKS.map((tick) => {
            const angleDeg = -120 + (tick / 400) * 240;
            const rad = ((angleDeg - 90) * Math.PI) / 180;
            const x1 = 110 + Math.cos(rad) * 65;
            const y1 = 115 + Math.sin(rad) * 65;
            const x2 = 110 + Math.cos(rad) * 72;
            const y2 = 115 + Math.sin(rad) * 72;
            return (
              <line
                key={tick}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(231,244,235,0.45)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            );
          })}

          {/* Analog needle */}
          <g
            transform={`rotate(${needleAngle} 110 115)`}
            className="transition-transform duration-200 ease-out"
          >
            <line
              x1="110"
              y1="115"
              x2="110"
              y2="46"
              stroke="#EDF5EE"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="110" cy="115" r="7" fill="#A9C5A8" stroke="#172D29" strokeWidth="2" />
          </g>
        </svg>

        {/* Center digital readout */}
        <div className=" -mt-6 text-center">
          <div className="tabular-nums font-mono text-4xl font-bold tracking-tight text-[hsl(var(--instrument-fg))]">
            {aqi}
          </div>
          <div className="mt-1 text-sm font-semibold text-[hsl(var(--instrument-fg))]">
            {meta.label}
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-xs text-[hsl(var(--instrument-muted))]">{meta.summary}</p>
    </div>
  );
}
