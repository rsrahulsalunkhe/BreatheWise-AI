import type { CommuteMode } from '@/types/family';

export const EMISSION_FACTORS_VERSION = '2024.1';

export type EmissionFactorBasis = 'vehicle_km' | 'passenger_km' | 'flat_day';

export interface EmissionFactorRecord {
  mode: CommuteMode;
  label: string;
  directTailpipeKgPerUnit: number;
  upstreamLifecycleKgPerUnit: number;
  units: 'kg CO2e / vehicle-km' | 'kg CO2e / passenger-km' | 'kg CO2e / work-day';
  factorBasis: EmissionFactorBasis;
  supportsOccupancy: boolean;
  geography: string;
  source: string;
  applicableYear: number;
  assumptions: string;
}

export const EMISSION_FACTORS: Record<CommuteMode, EmissionFactorRecord> = {
  car_petrol: {
    mode: 'car_petrol',
    label: 'Petrol Car',
    directTailpipeKgPerUnit: 0.168,
    upstreamLifecycleKgPerUnit: 0.038,
    units: 'kg CO2e / vehicle-km',
    factorBasis: 'vehicle_km',
    supportsOccupancy: true,
    geography: 'Global / Urban Reference',
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (Medium Petrol Car)',
    applicableYear: 2024,
    assumptions: 'Divided by vehicle occupancy. Upstream covers fuel refining and distribution.',
  },
  car_diesel: {
    mode: 'car_diesel',
    label: 'Diesel Car',
    directTailpipeKgPerUnit: 0.171,
    upstreamLifecycleKgPerUnit: 0.036,
    units: 'kg CO2e / vehicle-km',
    factorBasis: 'vehicle_km',
    supportsOccupancy: true,
    geography: 'Global / Urban Reference',
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (Medium Diesel Car)',
    applicableYear: 2024,
    assumptions: 'Divided by vehicle occupancy. Higher cold-start NOx/PM in winter urban traffic.',
  },
  car_ev: {
    mode: 'car_ev',
    label: 'Electric Car',
    directTailpipeKgPerUnit: 0,
    upstreamLifecycleKgPerUnit: 0.095,
    units: 'kg CO2e / vehicle-km',
    factorBasis: 'vehicle_km',
    supportsOccupancy: true,
    geography: 'Mixed Grid Reference (India / Global Average)',
    source: 'IEA Grid Electricity Emission Intensity & DESNZ Battery EV Factor',
    applicableYear: 2024,
    assumptions:
      'Zero direct tailpipe emissions, but non-zero electricity-generation and lifecycle emissions.',
  },
  motorcycle: {
    mode: 'motorcycle',
    label: 'Motorcycle / Scooter',
    directTailpipeKgPerUnit: 0.083,
    upstreamLifecycleKgPerUnit: 0.019,
    units: 'kg CO2e / vehicle-km',
    factorBasis: 'vehicle_km',
    supportsOccupancy: true,
    geography: 'Global / Urban Reference',
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (Average Motorcycle)',
    applicableYear: 2024,
    assumptions: 'Divided by rider occupancy (1–2). Offers minimal protection from ambient PM2.5.',
  },
  carpool: {
    mode: 'carpool',
    label: 'Carpool (Shared Car)',
    directTailpipeKgPerUnit: 0.168,
    upstreamLifecycleKgPerUnit: 0.038,
    units: 'kg CO2e / vehicle-km',
    factorBasis: 'vehicle_km',
    supportsOccupancy: true,
    geography: 'Global / Urban Reference',
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (Medium Petrol Car Shared)',
    applicableYear: 2024,
    assumptions: 'Vehicle emissions divided by total carpool occupancy (typically 2–4).',
  },
  bus_diesel: {
    mode: 'bus_diesel',
    label: 'City Bus',
    directTailpipeKgPerUnit: 0.089,
    upstreamLifecycleKgPerUnit: 0.018,
    units: 'kg CO2e / passenger-km',
    factorBasis: 'passenger_km',
    supportsOccupancy: false,
    geography: 'Urban Transit Reference',
    source: 'UK DESNZ / DEFRA GHG Conversion Factors (Local Bus Average)',
    applicableYear: 2024,
    assumptions: 'Already expressed per passenger-km based on average urban bus load.',
  },
  metro_rail: {
    mode: 'metro_rail',
    label: 'Metro / Electric Train',
    directTailpipeKgPerUnit: 0,
    upstreamLifecycleKgPerUnit: 0.035,
    units: 'kg CO2e / passenger-km',
    factorBasis: 'passenger_km',
    supportsOccupancy: false,
    geography: 'Urban Electric Rail Reference',
    source: 'UK DESNZ / DEFRA & IEA Rail Electricity Intensity Reference',
    applicableYear: 2024,
    assumptions: 'Per passenger-km. Zero street-level tailpipe exhaust; includes grid electricity.',
  },
  bicycle: {
    mode: 'bicycle',
    label: 'Bicycle',
    directTailpipeKgPerUnit: 0,
    upstreamLifecycleKgPerUnit: 0.005,
    units: 'kg CO2e / passenger-km',
    factorBasis: 'passenger_km',
    supportsOccupancy: false,
    geography: 'Global',
    source: 'European Cyclists’ Federation Lifecycle Reference',
    applicableYear: 2024,
    assumptions:
      'Zero tailpipe emissions; small lifecycle manufacturing factor. Avoid during hazardous AQI.',
  },
  walk: {
    mode: 'walk',
    label: 'Walking',
    directTailpipeKgPerUnit: 0,
    upstreamLifecycleKgPerUnit: 0,
    units: 'kg CO2e / passenger-km',
    factorBasis: 'passenger_km',
    supportsOccupancy: false,
    geography: 'Global',
    source: 'Zero-Motorized-Emission Baseline',
    applicableYear: 2024,
    assumptions: 'Zero motorized transport emissions. Avoid brisk walking during hazardous AQI.',
  },
  remote: {
    mode: 'remote',
    label: 'Work From Home',
    directTailpipeKgPerUnit: 0,
    upstreamLifecycleKgPerUnit: 0.45,
    units: 'kg CO2e / work-day',
    factorBasis: 'flat_day',
    supportsOccupancy: false,
    geography: 'Global / Residential Grid Reference',
    source: 'IEA Working From Home Energy Footprint Estimate',
    applicableYear: 2024,
    assumptions:
      'Eliminates commute travel; includes modest incremental home computing/lighting electricity.',
  },
};
