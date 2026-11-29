export type AqiCategory =
  'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';

export type InversionRisk = 'low' | 'moderate' | 'high' | 'severe';

export type UncertaintyLevel = 'low' | 'moderate' | 'high';

export interface PollutantMetrics {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  co: number | null;
  so2: number | null;
}

export interface HourlyForecastPoint {
  timestamp: string;
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  co: number;
  so2: number;
  temperatureC: number;
  windSpeedKmh: number;
  boundaryLayerM: number;
}

export interface DailyForecastPoint {
  date: string;
  minAqi: number;
  maxAqi: number;
  avgPm25: number;
  dominantPollutant: keyof PollutantMetrics;
  uncertainty: UncertaintyLevel;
}

export type AirQualityDataModeState = 'live-model' | 'cached-model' | 'demo-scenario';

export interface AirQualitySnapshot {
  locationName: string;
  region: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  aqi: number;
  category: AqiCategory;
  dominantPollutant: keyof PollutantMetrics;
  pollutants: PollutantMetrics;
  missingPollutants: Array<keyof PollutantMetrics>;
  hourly: HourlyForecastPoint[];
  multiDay: DailyForecastPoint[];
  forecastTime: string;
  updatedAt: string;
  source: 'live-open-meteo' | 'offline-fixture';
  dataModeState: AirQualityDataModeState;
  inversionRisk: InversionRisk;
}

export interface CityPreset {
  id: string;
  name: string;
  region: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
  winterSmogProfile: string;
}
