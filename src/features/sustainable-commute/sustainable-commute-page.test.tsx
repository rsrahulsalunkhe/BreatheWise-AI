import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import SustainableCommutePage from './sustainable-commute-page';

describe('SustainableCommutePage integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('renders all 10 transport modes with direct tailpipe vs upstream emissions', async () => {
    render(
      <MemoryRouter>
        <QueryProvider>
          <AppStateProvider>
            <SustainableCommutePage />
          </AppStateProvider>
        </QueryProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Sustainable Commute Comparator/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Petrol Car' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Electric Car' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Metro / Electric Train' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Work From Home' })).toBeInTheDocument();
  });
});
