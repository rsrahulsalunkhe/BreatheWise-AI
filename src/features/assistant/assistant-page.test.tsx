import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { DEFAULT_APP_SETTINGS } from '@/data/fixtures/default-profile';
import { STORAGE_KEYS } from '@/services/storage/local-storage';
import AssistantPage from './assistant-page';

describe('AssistantPage integration', () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.APP_SETTINGS,
      JSON.stringify({ ...DEFAULT_APP_SETTINGS, dataMode: 'offline-demo' })
    );
  });

  afterEach(() => {
    delete (globalThis as { LanguageModel?: unknown }).LanguageModel;
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('responds to a suggested question chip with structured, source-linked guidance and supports clearing', async () => {
    const user = userEvent.setup({ delay: null });

    render(
      <MemoryRouter>
        <QueryProvider>
          <AppStateProvider>
            <AssistantPage />
          </AppStateProvider>
        </QueryProvider>
      </MemoryRouter>
    );

    const quickButton = await screen.findByRole('button', {
      name: /Is it advisable for my child to play outdoors today\?/i,
    });
    await user.click(quickButton);

    expect(await screen.findByText(/Recommended Actions/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Sources:/i)).toBeInTheDocument();

    const clearButton = screen.getByRole('button', { name: /Clear Conversation/i });
    await user.click(clearButton);
    expect(screen.queryByText(/Recommended Actions/i)).not.toBeInTheDocument();
  });

  it('supports stopping an in-progress AI generation via Stop Generating button', async () => {
    const user = userEvent.setup({ delay: null });
    const destroySpy = vi.fn();

    (globalThis as { LanguageModel?: unknown }).LanguageModel = {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        prompt: (_input: string, options?: { signal?: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            options?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
        destroy: destroySpy,
      }),
    };

    render(
      <MemoryRouter>
        <QueryProvider>
          <AppStateProvider>
            <AssistantPage />
          </AppStateProvider>
        </QueryProvider>
      </MemoryRouter>
    );

    const quickButton = await screen.findByRole('button', {
      name: /Should I open my windows now\?/i,
    });
    await user.click(quickButton);

    const stopButton = await screen.findByRole('button', { name: /Stop Generating/i });
    await user.click(stopButton);

    expect(screen.queryByRole('button', { name: /Stop Generating/i })).not.toBeInTheDocument();
    expect(destroySpy).toHaveBeenCalled();
  });

  it('supports Enable On-Device AI consent button and free-text prompt form submission', async () => {
    const user = userEvent.setup({ delay: null });

    (globalThis as { LanguageModel?: unknown }).LanguageModel = {
      availability: vi.fn().mockResolvedValue('downloadable'),
      create: vi.fn().mockRejectedValue(new Error('Model weights not yet cached')),
    };

    render(
      <MemoryRouter>
        <QueryProvider>
          <AppStateProvider>
            <AssistantPage />
          </AppStateProvider>
        </QueryProvider>
      </MemoryRouter>
    );

    const enableBtn = await screen.findByRole('button', { name: /Enable On-Device AI/i });
    await user.click(enableBtn);

    const input = screen.getByLabelText(/Ask BreatheWise AI a question/i);
    await user.type(input, 'Why is winter smog worse?');
    await user.click(screen.getByRole('button', { name: /Send/i }));

    expect(await screen.findByText(/Recommended Actions/i)).toBeInTheDocument();
  });
});
