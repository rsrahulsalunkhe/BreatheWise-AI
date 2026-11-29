import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatHourLabel } from '@/lib/utils';
import type { HourlyForecastPoint } from '@/types/air-quality';

export function ForecastChart({
  hourly,
  highContrast = false,
}: {
  hourly: HourlyForecastPoint[];
  highContrast?: boolean;
}) {
  const chartData = hourly.map((point) => ({
    time: formatHourLabel(point.timestamp),
    aqi: point.aqi,
    pm25: point.pm25,
    no2: point.no2,
  }));

  const aqiStroke = highContrast ? '#172B25' : '#245B45';
  const pm25Stroke = highContrast ? '#991B1B' : '#B45309';

  return (
    <div
      className="h-72 w-full rounded-xl border bg-background/60 p-2"
      role="img"
      aria-label="24-hour US AQI and PM2.5 hourly forecast line chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="aqiChartFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={aqiStroke} stopOpacity={0.26} />
              <stop offset="95%" stopColor={aqiStroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="time" tick={{ fontSize: 12 }} minTickGap={24} />
          <YAxis tick={{ fontSize: 12 }} width={40} />
          <Tooltip
            contentStyle={{
              borderRadius: '0.75rem',
              border: '1px solid hsl(var(--border))',
              backgroundColor: 'hsl(var(--card))',
              color: 'hsl(var(--card-foreground))',
            }}
          />
          <Area
            type="monotone"
            dataKey="aqi"
            name="US AQI"
            stroke={aqiStroke}
            strokeWidth={2.5}
            fill="url(#aqiChartFill)"
          />
          <Area
            type="monotone"
            dataKey="pm25"
            name="PM2.5 (µg/m³)"
            stroke={pm25Stroke}
            strokeWidth={2}
            fillOpacity={0}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
