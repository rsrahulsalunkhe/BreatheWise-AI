import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_APP_SETTINGS, DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';
import { DEFAULT_ROUTINE_ACTIVITIES } from '@/data/fixtures/default-routine';
import {
  INITIAL_COMMUNITY_ACTIONS,
  type CommunityActionItem,
} from '@/data/fixtures/community-alerts';
import {
  AppSettingsSchema,
  CommunityActionsSchema,
  DEFAULT_INDOOR_ASSESSMENT,
  IndoorAssessmentSchema,
  NeighborhoodPlanSchema,
  STORAGE_KEYS,
  clearAllAppStorage,
  loadInitialCommunityActions,
  loadInitialIndoorAssessment,
  loadInitialNeighborhoodPlan,
  loadInitialProfile,
  loadInitialSettings,
  saveProfileWithConsent,
  saveValidatedStorage,
} from '@/services/storage/local-storage';
import type { FamilyProfile } from '@/types/family';
import type { IndoorAssessment } from '@/types/indoor';
import type { RoutineActivity } from '@/types/routine';
import type { AppSettings } from '@/types/settings';

interface AppStateContextValue {
  profile: FamilyProfile;
  settings: AppSettings;
  communityActions: CommunityActionItem[];
  neighborhoodPlan: string;
  routineActivities: RoutineActivity[];
  indoorAssessment: IndoorAssessment;
  updateProfile: (next: FamilyProfile) => void;
  updateSettings: (next: AppSettings) => void;
  updateRoutineActivities: (next: RoutineActivity[]) => void;
  resetRoutineActivities: () => void;
  updateIndoorAssessment: (next: IndoorAssessment) => void;
  toggleCommunitySaved: (id: string) => void;
  toggleCommunityCompleted: (id: string) => void;
  updateNeighborhoodPlan: (next: string) => void;
  resetAllData: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<FamilyProfile>(() => loadInitialProfile());
  const [settings, setSettings] = useState<AppSettings>(() => loadInitialSettings());
  const [communityActions, setCommunityActions] = useState<CommunityActionItem[]>(() =>
    loadInitialCommunityActions()
  );
  const [neighborhoodPlan, setNeighborhoodPlan] = useState<string>(() =>
    loadInitialNeighborhoodPlan()
  );
  const [routineActivities, setRoutineActivities] = useState<RoutineActivity[]>(
    DEFAULT_ROUTINE_ACTIVITIES
  );
  const [indoorAssessment, setIndoorAssessment] = useState<IndoorAssessment>(() =>
    loadInitialIndoorAssessment()
  );

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [settings.theme, settings.reduceMotion]);

  const updateProfile = useCallback((next: FamilyProfile) => {
    setProfile(next);
    saveProfileWithConsent(next);
  }, []);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveValidatedStorage(STORAGE_KEYS.APP_SETTINGS, AppSettingsSchema, next);
  }, []);

  const toggleCommunitySaved = useCallback((id: string) => {
    setCommunityActions((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, saved: !item.saved } : item));
      saveValidatedStorage(STORAGE_KEYS.COMMUNITY, CommunityActionsSchema, next);
      return next;
    });
  }, []);

  const toggleCommunityCompleted = useCallback((id: string) => {
    setCommunityActions((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      );
      saveValidatedStorage(STORAGE_KEYS.COMMUNITY, CommunityActionsSchema, next);
      return next;
    });
  }, []);

  const updateNeighborhoodPlan = useCallback((next: string) => {
    setNeighborhoodPlan(next);
    saveValidatedStorage(STORAGE_KEYS.NEIGHBORHOOD_PLAN, NeighborhoodPlanSchema, next);
  }, []);

  const updateRoutineActivities = useCallback((next: RoutineActivity[]) => {
    setRoutineActivities(next);
  }, []);

  const resetRoutineActivities = useCallback(() => {
    setRoutineActivities(DEFAULT_ROUTINE_ACTIVITIES);
  }, []);

  const updateIndoorAssessment = useCallback((next: IndoorAssessment) => {
    setIndoorAssessment(next);
    saveValidatedStorage(STORAGE_KEYS.INDOOR_ASSESSMENT, IndoorAssessmentSchema, next);
  }, []);

  const resetAllData = useCallback(() => {
    clearAllAppStorage();
    setProfile(DEFAULT_FAMILY_PROFILE);
    setSettings(DEFAULT_APP_SETTINGS);
    setCommunityActions(INITIAL_COMMUNITY_ACTIONS);
    setNeighborhoodPlan('');
    setRoutineActivities(DEFAULT_ROUTINE_ACTIVITIES);
    setIndoorAssessment(DEFAULT_INDOOR_ASSESSMENT);
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      profile,
      settings,
      communityActions,
      neighborhoodPlan,
      routineActivities,
      indoorAssessment,
      updateProfile,
      updateSettings,
      updateRoutineActivities,
      resetRoutineActivities,
      updateIndoorAssessment,
      toggleCommunitySaved,
      toggleCommunityCompleted,
      updateNeighborhoodPlan,
      resetAllData,
    }),
    [
      profile,
      settings,
      communityActions,
      neighborhoodPlan,
      routineActivities,
      indoorAssessment,
      updateProfile,
      updateSettings,
      updateRoutineActivities,
      resetRoutineActivities,
      updateIndoorAssessment,
      toggleCommunitySaved,
      toggleCommunityCompleted,
      updateNeighborhoodPlan,
      resetAllData,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
