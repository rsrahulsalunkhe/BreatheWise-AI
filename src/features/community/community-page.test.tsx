import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import CommunityPage from './community-page';

function renderCommunity() {
  return render(
    <MemoryRouter>
      <QueryProvider>
        <AppStateProvider>
          <CommunityPage />
        </AppStateProvider>
      </QueryProvider>
    </MemoryRouter>
  );
}

describe('CommunityPage integration', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('tracks saved/completed commitments and neighborhood plan locally without fabricated counts', async () => {
    const user = userEvent.setup({ delay: null });
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const printMock = vi.fn();
    Object.defineProperty(window, 'print', { value: printMock, configurable: true });

    const { unmount } = renderCommunity();

    expect((await screen.findAllByText(/Locally Tracked/i)).length).toBeGreaterThan(0);
    expect(screen.getByText('Organize Shared School Transport')).toBeInTheDocument();
    expect(screen.getByText('Prepare Community Severe-Smog Checklists')).toBeInTheDocument();

    const saveButtons = screen.getAllByRole('button', { name: /^Save$/i });
    if (saveButtons[0]) {
      await user.click(saveButtons[0]);
    }

    const markButtons = screen.getAllByRole('button', { name: /Mark Complete/i });
    const firstMark = markButtons[0];
    if (firstMark) {
      await user.click(firstMark);
    }

    const planInput = screen.getByLabelText(/Household or neighbourhood action plan notes/i);
    await user.type(planInput, 'Carpool with Sector 14 neighbors');

    const copyButtons = screen.getAllByRole('button', { name: /Copy Message/i });
    const firstCopy = copyButtons[0];
    if (firstCopy) {
      await user.click(firstCopy);
    }
    expect(writeTextMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Share Summary/i }));
    expect(writeTextMock).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole('button', { name: /Print Awareness Card/i }));
    expect(printMock).toHaveBeenCalledTimes(1);

    // Verify local persistence across remount
    unmount();
    renderCommunity();

    expect(await screen.findByDisplayValue('Carpool with Sector 14 neighbors')).toBeInTheDocument();
    expect(screen.getByText('1 / 8')).toBeInTheDocument();
  });
});
