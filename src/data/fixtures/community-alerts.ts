export type CommunityActionCategory =
  | 'school_transport'
  | 'anti_idling'
  | 'errands'
  | 'public_transport'
  | 'open_burning'
  | 'verified_info'
  | 'household_practices'
  | 'smog_checklist';

export interface CommunityActionItem {
  id: string;
  category: CommunityActionCategory;
  title: string;
  description: string;
  practicalSteps: string;
  educationalMessage: string;
  saved: boolean;
  completed: boolean;
}

export const INITIAL_COMMUNITY_ACTIONS: CommunityActionItem[] = [
  {
    id: 'comm-1',
    category: 'school_transport',
    title: 'Organize Shared School Transport',
    description:
      'Coordinate a 2–4 family carpool or shared school van to replace multiple solo drop-off trips.',
    practicalSteps:
      'Agree on a rotating weekly pickup schedule with neighbors along the same school route and keep cabin air set to recirculate during high smog.',
    educationalMessage:
      'Sharing morning school drop-off rides with 2–3 nearby families cuts gate-side traffic and tailpipe emissions while keeping kids in enclosed transit during winter smog.',
    saved: true,
    completed: false,
  },
  {
    id: 'comm-2',
    category: 'anti_idling',
    title: 'Reduce Vehicle Idling Near Schools',
    description:
      'Switch off engines while waiting at school gates, clinics, and neighborhood markets.',
    practicalSteps:
      'Turn off the ignition whenever stopped for more than 30 seconds, especially where children and older adults wait.',
    educationalMessage:
      'Turning off idling engines near school gates immediately reduces concentrated exhaust fumes at children’s breathing height.',
    saved: true,
    completed: false,
  },
  {
    id: 'comm-3',
    category: 'errands',
    title: 'Combine Neighbourhood Errands',
    description:
      'Batch grocery, pharmacy, and parcel pickups with neighbors or into a single midday trip.',
    practicalSteps:
      'Keep a shared household list and schedule consolidated errands during afternoon dispersion windows when practical.',
    educationalMessage:
      'Batching neighborhood errands into one midday trip reduces cold-start engine emissions and avoids early-morning smog peaks.',
    saved: false,
    completed: false,
  },
  {
    id: 'comm-4',
    category: 'public_transport',
    title: 'Promote Public & Electric Rail Transport',
    description:
      'Choose metro, electric rail, or shared buses over solo combustion vehicles when routes allow.',
    practicalSteps:
      'Use feeder transit or shared rides for last-mile links and wear a fitted N95/FFP2 respirator on open platforms during high AQI.',
    educationalMessage:
      'Replacing solo car commutes with metro or bus transit reduces street-level NO2 and per-person carbon emissions.',
    saved: false,
    completed: false,
  },
  {
    id: 'comm-5',
    category: 'open_burning',
    title: 'Avoid Open Waste & Leaf Burning',
    description:
      'Never burn dry leaves, garden trimmings, or household waste—especially during calm winter evenings.',
    practicalSteps:
      'Compost dry garden leaves or use municipal green-waste collection instead of evening bonfires or trash burning.',
    educationalMessage:
      'Open burning of leaves and waste releases dense PM2.5 smoke that gets trapped near ground level during winter inversions.',
    saved: true,
    completed: false,
  },
  {
    id: 'comm-6',
    category: 'verified_info',
    title: 'Share Verified Air Quality Information',
    description:
      'Share transparent US AQI / CPCB readings and evidence-based precautions instead of rumors.',
    practicalSteps:
      'Always cite the data source, timestamp, and AQI scale when sharing air quality updates with family or resident groups.',
    educationalMessage:
      'Checking verified air quality sources (with timestamp and scale) helps families time outdoor errands and avoid misinformation.',
    saved: false,
    completed: false,
  },
  {
    id: 'comm-7',
    category: 'household_practices',
    title: 'Encourage Low-Emission Household Practices',
    description:
      'Adopt damp cleaning, kitchen exhaust ventilation, and zero indoor smoke (no incense/candles during smog).',
    practicalSteps:
      'Share practical zero-cost indoor tips—like damp mopping and pot lids while cooking—with neighbors and extended family.',
    educationalMessage:
      'Simple zero-cost habits like damp mopping, kitchen exhaust fans, and skipping incense keep indoor air cleaner during smoggy weeks.',
    saved: false,
    completed: false,
  },
  {
    id: 'comm-8',
    category: 'smog_checklist',
    title: 'Prepare Community Severe-Smog Checklists',
    description:
      'Help elderly neighbors and families with young children prepare a practical severe-smog checklist.',
    practicalSteps:
      'Identify nearby air-conditioned public libraries or community hubs and check in on elderly neighbors who live alone.',
    educationalMessage:
      'Preparing a simple severe-smog checklist helps vulnerable neighbors know when to stay indoors, run exhaust fans, and find cleaner-air spaces.',
    saved: false,
    completed: false,
  },
];
