import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppErrorBoundary } from './error-boundary';
import { EmptyState, ErrorState, LoadingSkeleton, OfflineBanner } from './state-views';

function ThrowingChild(): never {
  throw new Error('Simulated render crash');
}

describe('Feedback & State Views', () => {
  it('renders LoadingSkeleton, ErrorState with retry, EmptyState with action, and OfflineBanner', async () => {
    const user = userEvent.setup({ delay: null });
    const onRetry = vi.fn();
    const onAction = vi.fn();

    render(
      <div>
        <LoadingSkeleton label="Loading test..." />
        <ErrorState title="Network error" description="Try again" onRetry={onRetry} />
        <EmptyState
          title="No items"
          description="Add one"
          actionLabel="Add now"
          onAction={onAction}
        />
        <OfflineBanner isOffline={true} isDemoMode={false} />
      </div>
    );

    expect(screen.getByText('Loading test...')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Add now/i }));
    expect(onAction).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/Offline detected/i)).toBeInTheDocument();
  });

  it('catches rendering errors in AppErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <AppErrorBoundary>
        <ThrowingChild />
      </AppErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated render crash/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
