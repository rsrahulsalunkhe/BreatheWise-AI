import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import FamilyProfilePage from './family-profile-page';

function renderProfile() {
  return render(
    <MemoryRouter>
      <QueryProvider>
        <AppStateProvider>
          <FamilyProfilePage />
        </AppStateProvider>
      </QueryProvider>
    </MemoryRouter>
  );
}

describe('FamilyProfilePage integration', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('validates inputs, applies household profile changes, and supports resetting', async () => {
    const user = userEvent.setup({ delay: null });
    renderProfile();

    const childrenInput = await screen.findByLabelText(/Children & Teens/i);
    await user.clear(childrenInput);
    await user.type(childrenInput, '2');

    await user.click(screen.getByRole('button', { name: /Apply Household Profile/i }));
    expect(
      await screen.findByText(/Profile updated in session memory only\./i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reset Profile/i }));
    expect(childrenInput).toHaveValue(1);
  });
});
