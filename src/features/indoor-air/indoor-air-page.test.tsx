import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import IndoorAirPage from './indoor-air-page';

function renderIndoorPage() {
  return render(
    <MemoryRouter>
      <QueryProvider>
        <AppStateProvider>
          <IndoorAirPage />
        </AppStateProvider>
      </QueryProvider>
    </MemoryRouter>
  );
}

describe('IndoorAirPage integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('shows unmeasured state by default, marks manual readings as user-entered, and persists completed checklist items', async () => {
    const user = userEvent.setup();
    const { unmount } = renderIndoorPage();

    expect(await screen.findByText('Indoor air quality not measured.')).toBeInTheDocument();
    expect(screen.getByText(/0% Checklist Completion/i)).toBeInTheDocument();

    // Enter a manual reading
    const sensorInput = screen.getByLabelText(/Optional: Enter Your Indoor PM2\.5 Sensor Reading/i);
    await user.type(sensorInput, '42');
    expect(await screen.findByText('User-entered data')).toBeInTheDocument();
    expect(screen.getByText('42 µg/m³ PM2.5')).toBeInTheDocument();

    // Update cooking method, budget, rooms, and exposure habits
    await user.selectOptions(screen.getByLabelText(/Cooking Method/i), 'solid_fuel');
    await user.selectOptions(screen.getByLabelText(/Available Budget/i), 'constrained');
    await user.selectOptions(screen.getByLabelText(/Smoking Exposure/i), 'indoor');
    await user.selectOptions(screen.getByLabelText(/Incense or Candle Usage/i), 'daily');
    await user.selectOptions(screen.getByLabelText(/Cleaning Habits/i), 'dry_sweep_broom');
    await user.selectOptions(
      screen.getByLabelText(/Window Ventilation Habits/i),
      'morning_evening'
    );
    const roomsInput = screen.getByLabelText(/Number of Rooms/i);
    await user.clear(roomsInput);
    await user.type(roomsInput, '5');

    // Complete first checklist item
    const markButtons = screen.getAllByRole('button', { name: /Mark Action Completed/i });
    const firstBtn = markButtons[0];
    if (firstBtn) {
      await user.click(firstBtn);
    }
    expect(screen.getByText(/14% Checklist Completion/i)).toBeInTheDocument();

    // Unmount and remount to verify localStorage persistence
    unmount();
    renderIndoorPage();

    expect(await screen.findByText(/14% Checklist Completion/i)).toBeInTheDocument();
    expect(screen.getByText('42 µg/m³ PM2.5')).toBeInTheDocument();
  });
});
