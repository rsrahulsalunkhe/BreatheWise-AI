import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/layouts/app-shell';
import { LoadingState } from '@/components/feedback/state-views';
import DashboardPage from '@/features/dashboard/dashboard-page';

const AssistantPage = lazy(() => import('@/features/assistant/assistant-page'));
const RoutinePlannerPage = lazy(() => import('@/features/routine-planner/routine-planner-page'));
const IndoorAirPage = lazy(() => import('@/features/indoor-air/indoor-air-page'));
const SustainableCommutePage = lazy(
  () => import('@/features/sustainable-commute/sustainable-commute-page')
);
const ImpactSimulatorPage = lazy(() => import('@/features/impact-simulator/impact-simulator-page'));
const CommunityPage = lazy(() => import('@/features/community/community-page'));
const FamilyProfilePage = lazy(() => import('@/features/family-profile/family-profile-page'));
const SettingsPage = lazy(() => import('@/features/settings/settings-page'));

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppShell>
        <Suspense fallback={<LoadingState label="Loading module..." />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/planner" element={<RoutinePlannerPage />} />
            <Route path="/indoor-air" element={<IndoorAirPage />} />
            <Route path="/commute" element={<SustainableCommutePage />} />
            <Route path="/impact" element={<ImpactSimulatorPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/profile" element={<FamilyProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </BrowserRouter>
  );
}
