import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import RoutinePlannerPage from './routine-planner-page';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
    },
  });
}

describe('RoutinePlannerPage integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders comparison summary, supports adding an activity, accepting, and sharing', async () => {
    const user = userEvent.setup({ delay: null });
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const queryClient = createTestQueryClient();
    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <AppStateProvider>
            <RoutinePlannerPage />
          </AppStateProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );

    const printMock = vi.fn();
    Object.defineProperty(window, 'print', { value: printMock, configurable: true });

    expect(
      await screen.findByText(/Original vs\. Suggested Routine Comparison/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not guarantee a specific reduction in health risk/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add Activity/i }));
    await user.type(screen.getByLabelText(/Activity Name/i), 'Afternoon Balconies Sweep');
    await user.click(screen.getByRole('button', { name: /Add to Routine/i }));

    expect(await screen.findByText('Afternoon Balconies Sweep')).toBeInTheDocument();

    // Reorder & Edit & Print controls
    const moveDownBtn = screen.getByRole('button', {
      name: /Move Afternoon Balconies Sweep down/i,
    });
    if (!moveDownBtn.hasAttribute('disabled')) {
      await user.click(moveDownBtn);
    }
    const moveUpBtn = screen.getByRole('button', { name: /Move Afternoon Balconies Sweep up/i });
    if (!moveUpBtn.hasAttribute('disabled')) {
      await user.click(moveUpBtn);
    }

    const acceptButtons = screen.getAllByRole('button', { name: /Accept/i });
    const firstAccept = acceptButtons[0];
    if (firstAccept) {
      await user.click(firstAccept);
      expect(firstAccept).toHaveAttribute('aria-pressed', 'true');
    }

    const rejectButtons = screen.getAllByRole('button', { name: /Reject/i });
    if (rejectButtons[1]) {
      await user.click(rejectButtons[1]);
      expect(rejectButtons[1]).toHaveAttribute('aria-pressed', 'true');
    }

    await user.click(screen.getByRole('button', { name: /Print/i }));
    expect(printMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Share/i }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Delete Afternoon Balconies Sweep/i }));
    expect(screen.queryByText('Afternoon Balconies Sweep')).not.toBeInTheDocument();
  });
});
