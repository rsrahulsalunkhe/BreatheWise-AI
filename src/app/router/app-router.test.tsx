import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import { AppRouter } from './app-router';

describe('AppRouter integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('renders the Dashboard route and redirects unknown routes back to /', async () => {
    window.history.pushState({}, '', '/non-existent-route');
    render(
      <QueryProvider>
        <AppStateProvider>
          <AppRouter />
        </AppStateProvider>
      </QueryProvider>
    );

    expect(
      await screen.findByText(/Household Air Monitor/i, {}, { timeout: 8000 })
    ).toBeInTheDocument();
  });
});
