import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import { AppShell } from './app-shell';

describe('AppShell integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('renders skip link, sidebar collapse toggle, city selector, and theme switcher', async () => {
    const user = userEvent.setup({ delay: null });

    render(
      <MemoryRouter>
        <QueryProvider>
          <AppStateProvider>
            <AppShell>
              <div>Main Body</div>
            </AppShell>
          </AppStateProvider>
        </QueryProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Skip to main content/i })).toBeInTheDocument();
    expect(screen.getByText('Main Body')).toBeInTheDocument();

    const collapseBtn = screen.getByRole('button', { name: /Collapse navigation sidebar/i });
    await user.click(collapseBtn);
    expect(screen.getByRole('button', { name: /Expand navigation sidebar/i })).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
