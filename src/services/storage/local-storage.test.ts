import { afterEach, describe, expect, it } from 'vitest';
import {
  AppSettingsSchema,
  STORAGE_KEYS,
  clearAllAppStorage,
  loadInitialCommunityActions,
  loadInitialIndoorAssessment,
  loadInitialNeighborhoodPlan,
  loadInitialProfile,
  loadInitialSettings,
  loadValidatedStorage,
  saveProfileWithConsent,
  saveValidatedStorage,
} from './local-storage';
import { DEFAULT_APP_SETTINGS, DEFAULT_FAMILY_PROFILE } from '@/data/fixtures/default-profile';

describe('Validated LocalStorage Service', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('rejects corrupted JSON and oversized payloads (> 64 KB) safely', () => {
    window.localStorage.setItem(STORAGE_KEYS.APP_SETTINGS, '{not-valid-json');
    expect(loadInitialSettings()).toEqual(DEFAULT_APP_SETTINGS);

    const oversized = JSON.stringify({ data: 'x'.repeat(70_000) });
    window.localStorage.setItem(STORAGE_KEYS.APP_SETTINGS, oversized);
    expect(
      loadValidatedStorage(STORAGE_KEYS.APP_SETTINGS, AppSettingsSchema, DEFAULT_APP_SETTINGS)
    ).toEqual(DEFAULT_APP_SETTINGS);
  });

  it('validates persisted settings, indoor assessment, and community actions', () => {
    saveValidatedStorage(STORAGE_KEYS.APP_SETTINGS, AppSettingsSchema, {
      ...DEFAULT_APP_SETTINGS,
      theme: 'dark',
    });
    expect(loadInitialSettings().theme).toBe('dark');

    expect(loadInitialIndoorAssessment().manualIndoorPm25).toBeNull();
    expect(loadInitialCommunityActions()).toHaveLength(8);
    expect(loadInitialNeighborhoodPlan()).toBe('');

    clearAllAppStorage();
    expect(window.localStorage.getItem(STORAGE_KEYS.APP_SETTINGS)).toBeNull();
  });

  it('strips sensitive preference on save and respects consent toggle', () => {
    saveProfileWithConsent({
      ...DEFAULT_FAMILY_PROFILE,
      higherSensitivityPreference: 'high',
      persistOrdinaryPreferences: true,
    });
    const loaded = loadInitialProfile();
    // Sensitive preference is always reset to session default on load
    expect(loaded.higherSensitivityPreference).toBe(
      DEFAULT_FAMILY_PROFILE.higherSensitivityPreference
    );

    saveProfileWithConsent({
      ...DEFAULT_FAMILY_PROFILE,
      persistOrdinaryPreferences: false,
    });
    expect(window.localStorage.getItem(STORAGE_KEYS.FAMILY_PROFILE)).toBeNull();
  });
});
