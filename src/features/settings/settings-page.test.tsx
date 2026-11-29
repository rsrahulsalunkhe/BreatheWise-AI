import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import SettingsPage from './settings-page';

function renderSettings() {
  return render(
    <MemoryRouter>
      <QueryProvider>
        <AppStateProvider>
          <SettingsPage />
        </AppStateProvider>
      </QueryProvider>
    </MemoryRouter>
  );
}

describe('SettingsPage integration', () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('switches demo scenarios, toggles dark theme, and resets preferences', async () => {
    const user = userEvent.setup({ delay: null });
    renderSettings();

    const scenarioSelect = await screen.findByLabelText(/Demo Scenario/i);
    await user.selectOptions(scenarioSelect, 'stale_forecast');
    expect(scenarioSelect).toHaveValue('stale_forecast');

    const citySelect = screen.getByLabelText(/Winter Smog City Preset/i);
    await user.selectOptions(citySelect, 'mumbai');
    expect(citySelect).toHaveValue('mumbai');

    const citySearchInput = screen.getByLabelText(/Or Search Any City/i);
    await user.type(citySearchInput, 'Kanpur');
    await user.click(screen.getByRole('button', { name: /^Search$/i }));
    const kanpurResult = await screen.findByRole('button', { name: /Kanpur/i });
    await user.click(kanpurResult);

    const offlineToggle = screen.getByLabelText(/Force Offline Demo Mode/i);
    await user.click(offlineToggle);

    const highContrastToggle = screen.getByLabelText(/High-Contrast Chart Palette/i);
    await user.click(highContrastToggle);

    const darkToggle = screen.getByLabelText(/Dark Instrument Theme/i);
    await user.click(darkToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const reduceMotionToggle = screen.getByLabelText(/Reduce Motion/i);
    await user.click(reduceMotionToggle);
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true);

    const thresholdSelect = screen.getByLabelText(/Smog Advisory Banner Threshold/i);
    await user.selectOptions(thresholdSelect, '201');
    expect(thresholdSelect).toHaveValue('201');

    await user.click(screen.getByRole('button', { name: /Reset All/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(false);
    expect(scenarioSelect).toHaveValue('severe_winter_smog');
  });
});
