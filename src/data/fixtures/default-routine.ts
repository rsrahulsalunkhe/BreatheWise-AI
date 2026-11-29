import type { RoutineActivity, RoutineActivityType } from '@/types/routine';

export const ROUTINE_TYPE_LABELS: Record<RoutineActivityType, string> = {
  morning_exercise: 'Morning Exercise',
  school_dropoff_pickup: 'School Drop-off & Pickup',
  office_commute: 'Office Commuting',
  outdoor_work: 'Outdoor Work',
  grocery_shopping: 'Grocery Shopping',
  household_cleaning: 'Household Cleaning',
  cooking: 'Cooking',
  window_ventilation: 'Window Ventilation',
  evening_exercise: 'Evening Exercise',
  custom: 'Other Custom Activity',
};

export const DEFAULT_ROUTINE_ACTIVITIES: RoutineActivity[] = [
  {
    id: 'act-1',
    type: 'morning_exercise',
    name: 'Morning Brisk Walk',
    startMinute: 7 * 60, // 07:00
    durationMinutes: 45,
    environment: 'outdoor',
    flexibility: 'flexible',
    intensity: 'vigorous',
    transportMode: 'walk',
    applicableMember: 'adults',
  },
  {
    id: 'act-2',
    type: 'school_dropoff_pickup',
    name: 'Morning School Drop-Off',
    startMinute: 8 * 60, // 08:00
    durationMinutes: 30,
    environment: 'outdoor',
    flexibility: 'fixed',
    intensity: 'light',
    transportMode: 'car_petrol',
    applicableMember: 'children_teens',
  },
  {
    id: 'act-3',
    type: 'office_commute',
    name: 'Office Commute',
    startMinute: 9 * 60, // 09:00
    durationMinutes: 45,
    environment: 'outdoor',
    flexibility: 'fixed',
    intensity: 'light',
    transportMode: 'car_petrol',
    applicableMember: 'adults',
  },
  {
    id: 'act-4',
    type: 'window_ventilation',
    name: 'Home Cross-Ventilation',
    startMinute: 8 * 60 + 30, // 08:30
    durationMinutes: 20,
    environment: 'indoor',
    flexibility: 'flexible',
    intensity: 'light',
    transportMode: 'none',
    applicableMember: 'household',
  },
  {
    id: 'act-5',
    type: 'grocery_shopping',
    name: 'Neighborhood Grocery Run',
    startMinute: 18 * 60, // 18:00
    durationMinutes: 45,
    environment: 'outdoor',
    flexibility: 'flexible',
    intensity: 'light',
    transportMode: 'walk',
    applicableMember: 'elderly',
  },
  {
    id: 'act-6',
    type: 'cooking',
    name: 'Evening Meal Prep',
    startMinute: 19 * 60, // 19:00
    durationMinutes: 45,
    environment: 'indoor',
    flexibility: 'fixed',
    intensity: 'light',
    transportMode: 'none',
    applicableMember: 'household',
  },
];
