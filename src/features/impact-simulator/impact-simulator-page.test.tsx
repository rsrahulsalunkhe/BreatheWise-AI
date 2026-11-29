import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import ImpactSimulatorPage from './impact-simulator-page';

describe('ImpactSimulatorPage integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('displays transparent breakdown, opens sources dialog, warns on hazardous active travel, and saves scenarios', async () => {
    const user = userEvent.setup({ delay: null });

    render(
      <MemoryRouter>
        <QueryProvider>
          <AppStateProvider>
            <ImpactSimulatorPage />
          </AppStateProvider>
        </QueryProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Transparent Calculation Breakdown/i)).toBeInTheDocument();

    // Adjust commute timing & forecast window inputs
    await user.selectOptions(screen.getByLabelText(/Forecast Window/i), 'midday_dispersion');
    const tripsInput = screen.getByLabelText(/Trips per Day/i);
    await user.clear(tripsInput);
    await user.type(tripsInput, '2');
    const daysInput = screen.getByLabelText(/Working Days \/ Week/i);
    await user.clear(daysInput);
    await user.type(daysInput, '4');
    const costInput = screen.getByLabelText(/Optional Weekly Fuel\/Fare Diff/i);
    await user.type(costInput, '-5');

    // Select Walking as alternative during severe Delhi AQI -> triggers Safety Priority alert
    const walkingButtons = screen.getAllByRole('button', { name: 'Walking' });
    const altWalking = walkingButtons[1];
    if (altWalking) {
      await user.click(altWalking);
    }
    expect(await screen.findByText(/Safety Priority:/i)).toBeInTheDocument();

    // Open Sources & Assumptions dialog
    await user.click(screen.getByRole('button', { name: /Sources & Assumptions/i }));
    expect(await screen.findByText(/Emission Factors & Methodology/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close sources dialog/i }));

    // Save scenario, load it, and test Reset
    await user.type(screen.getByLabelText(/Scenario name/i), 'Winter Metro Shift');
    await user.click(screen.getByRole('button', { name: /Save Scenario/i }));
    const savedBtn = await screen.findByRole('button', { name: 'Winter Metro Shift' });
    expect(savedBtn).toBeInTheDocument();
    await user.click(savedBtn);
    await user.click(screen.getByRole('button', { name: /Reset/i }));
  }, 15000);
});
