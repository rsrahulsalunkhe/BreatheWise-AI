import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppErrorBoundary } from '@/components/feedback/error-boundary';
import { QueryProvider } from '@/app/providers/query-provider';
import { AppStateProvider } from '@/app/providers/app-state-context';
import { AppRouter } from '@/app/router/app-router';
import '@/styles/globals.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root not found in document.');
}

createRoot(rootElement).render(
  <StrictMode>
    <AppErrorBoundary>
      <QueryProvider>
        <AppStateProvider>
          <AppRouter />
        </AppStateProvider>
      </QueryProvider>
    </AppErrorBoundary>
  </StrictMode>
);
