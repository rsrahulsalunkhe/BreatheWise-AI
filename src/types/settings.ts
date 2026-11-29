export type DataMode = 'auto' | 'offline-demo';

export type DemoScenarioId =
  | 'favorable'
  | 'moderate'
  | 'unhealthy'
  | 'severe_winter_smog'
  | 'api_unavailable'
  | 'stale_forecast';

export type TemperatureUnit = 'C' | 'F';

export type ThemeMode = 'light' | 'dark';

export interface CustomLocation {
  name: string;
  region: string;
  country: string;
  timezone: string;
  latitude: number;
  longitude: number;
}

export interface AppSettings {
  dataMode: DataMode;
  demoScenario: DemoScenarioId;
  selectedCityId: string;
  customLocation: CustomLocation | null;
  temperatureUnit: TemperatureUnit;
  theme: ThemeMode;
  highContrastCharts: boolean;
  reduceMotion: boolean;
  alertsThresholdAqi: number;
}
