export interface AuthoritySource {
  id: string;
  authority: string;
  title: string;
  url: string;
}

export const ENVIRONMENTAL_AUTHORITIES: Record<string, AuthoritySource> = {
  'WHO-AQG-2021': {
    id: 'WHO-AQG-2021',
    authority: 'World Health Organization',
    title: 'WHO Global Air Quality Guidelines (2021)',
    url: 'https://www.who.int/publications/i/item/9789240034228',
  },
  'EPA-AQI-GUIDE': {
    id: 'EPA-AQI-GUIDE',
    authority: 'U.S. Environmental Protection Agency',
    title: 'Air Quality Index (AQI) Basics & Activity Guidance',
    url: 'https://www.airnow.gov/aqi/aqi-basics/',
  },
  'ASHRAE-241': {
    id: 'ASHRAE-241',
    authority: 'ASHRAE',
    title: 'Control of Infectious Aerosols & Indoor Air Filtration',
    url: 'https://www.ashrae.org/technical-resources/bookstore/ashrae-standard-241',
  },
  'CDC-NIOSH-RESPIRATOR': {
    id: 'CDC-NIOSH-RESPIRATOR',
    authority: 'CDC / NIOSH',
    title: 'Particulate Respirators & Particulate Filtration Guidance',
    url: 'https://www.cdc.gov/niosh/npptl/topics/respirators/disp_part/default.html',
  },
  'LBNL-COOKING-IAQ': {
    id: 'LBNL-COOKING-IAQ',
    authority: 'Lawrence Berkeley National Laboratory',
    title: 'Residential Cooking Pollutants & Range Hood Ventilation',
    url: 'https://iaqscience.lbl.gov/cooking-pollutants',
  },
  'CPCB-INDIA': {
    id: 'CPCB-INDIA',
    authority: 'Central Pollution Control Board (India)',
    title: 'National Air Quality Index & Winter Graded Response Resources',
    url: 'https://cpcb.nic.in/',
  },
};

export interface KnowledgeEntry {
  id: string;
  topic: 'inversion' | 'indoor' | 'commute' | 'health' | 'cooking' | 'masking';
  keywords: string[];
  title: string;
  summary: string;
  sourceId: keyof typeof ENVIRONMENTAL_AUTHORITIES;
  evidenceCitation: string;
}

export const SMOG_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'kb-inversion',
    topic: 'inversion',
    keywords: ['inversion', 'morning', 'evening', 'window', 'ventilate', 'when', 'outside', 'walk'],
    title: 'Winter Thermal Inversion & Dispersion Windows',
    summary:
      'During winter nights and early mornings, cold dense air is trapped under a warmer layer (shallow boundary layer < 250m), concentrating PM2.5 and NO2 near street level. Solar warming often lifts the mixing layer mid-afternoon, making it relatively cleaner—though still unhealthy if overall AQI remains above 150.',
    sourceId: 'EPA-AQI-GUIDE',
    evidenceCitation: 'U.S. EPA Air Quality Index Activity Guidance',
  },
  {
    id: 'kb-indoor',
    topic: 'indoor',
    keywords: ['indoor', 'hepa', 'purifier', 'air', 'home', 'filter', 'room', 'seal', 'windows'],
    title: 'Indoor PM2.5 Control & Envelope Sealing',
    summary:
      'Sealing window and door drafts, damp mopping instead of dry sweeping, and avoiding indoor combustion (incense, candles) reduce indoor particle buildup at zero cost. Where available, HEPA filtration sized for the room further lowers indoor PM2.5.',
    sourceId: 'ASHRAE-241',
    evidenceCitation: 'ASHRAE Indoor Air Filtration & Ventilation Guidance',
  },
  {
    id: 'kb-cooking',
    topic: 'cooking',
    keywords: ['cook', 'gas', 'stove', 'kitchen', 'exhaust', 'induction', 'no2', 'fumes'],
    title: 'Cooking Emissions & NO2 Control',
    summary:
      'Gas and solid-fuel cooking generate sharp indoor spikes of NO2 and ultrafine particles. Running an externally vented exhaust fan before and after cooking, covering pots with lids, and using electric appliances where available substantially lowers kitchen pollutant concentrations.',
    sourceId: 'LBNL-COOKING-IAQ',
    evidenceCitation: 'Lawrence Berkeley National Lab Residential Cooking IAQ Research',
  },
  {
    id: 'kb-commute',
    topic: 'commute',
    keywords: ['commute', 'car', 'metro', 'bus', 'bike', 'walk', 'drive', 'traffic', 'emission'],
    title: 'Low-Emission Commuting & Personal Exposure',
    summary:
      'Shifting solo combustion-car trips to electric rail/metro or shared transit reduces tailpipe emissions. However, during severe smog (US AQI > 150), personal respiratory safety takes priority over open-air cycling or brisk walking.',
    sourceId: 'WHO-AQG-2021',
    evidenceCitation: 'WHO Global Air Quality Guidelines (2021)',
  },
  {
    id: 'kb-masking',
    topic: 'masking',
    keywords: ['mask', 'n95', 'ffp2', 'surgical', 'cloth', 'child', 'school'],
    title: 'Respiratory Protection During Unavoidable Travel',
    summary:
      'When rigid school or work schedules require outdoor transit during high AQI, a well-fitted N95, KN95, or FFP2 respirator filters fine particulates far more effectively than cloth or loose surgical masks.',
    sourceId: 'CDC-NIOSH-RESPIRATOR',
    evidenceCitation: 'CDC / NIOSH Particulate Respirator Guidance',
  },
  {
    id: 'kb-health',
    topic: 'health',
    keywords: ['aqi', 'pm25', 'pm2.5', 'elderly', 'children', 'sensitive', 'protect'],
    title: 'Sensitive Groups & Exposure Reduction',
    summary:
      'Children breathe more air per unit of body weight than adults, and older adults or people with higher sensitivity experience greater strain from fine particulates. Lowering vigorous outdoor exertion during high AQI reduces inhaled particulate load.',
    sourceId: 'WHO-AQG-2021',
    evidenceCitation: 'WHO Global Air Quality Guidelines (2021)',
  },
];
