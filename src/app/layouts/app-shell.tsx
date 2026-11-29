import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Activity,
  Bot,
  CalendarClock,
  Home,
  LayoutDashboard,
  MapPin,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sliders,
  Sun,
  TrainFront,
  UserRound,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AqiBadge } from '@/components/shared/aqi-badge';
import { StatusIndicator } from '@/components/shared/status-indicator';
import { FreshnessIndicator } from '@/components/shared/freshness-indicator';
import { OfflineBanner } from '@/components/feedback/state-views';
import { CITY_PRESETS } from '@/data/fixtures/cities';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useServiceWorker } from '@/hooks/use-service-worker';
import { useAppState } from '@/app/providers/app-state-context';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/assistant', label: 'AI Assistant', shortLabel: 'Assistant', icon: Bot },
  { to: '/planner', label: 'Routine Planner', shortLabel: 'Planner', icon: CalendarClock },
  { to: '/indoor-air', label: 'Indoor Air', shortLabel: 'Indoor', icon: Home },
  { to: '/commute', label: 'Commute', shortLabel: 'Commute', icon: TrainFront },
  { to: '/impact', label: 'Impact Simulator', shortLabel: 'Impact', icon: Sliders },
  { to: '/community', label: 'Community', shortLabel: 'Community', icon: Users },
  { to: '/profile', label: 'Family Profile', shortLabel: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS = NAV_ITEMS.slice(0, 4);
const MOBILE_MORE_TABS = NAV_ITEMS.slice(4);

export function AppShell({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const { settings, updateSettings } = useAppState();
  const { data: airQuality, isFetching, refetch } = useAirQuality();
  const isOnline = useOnlineStatus();
  const { updateAvailable, applyUpdate } = useServiceWorker();

  const toggleTheme = () => {
    updateSettings({
      ...settings,
      theme: settings.theme === 'dark' ? 'light' : 'dark',
    });
  };

  const isLive = airQuality?.source === 'live-open-meteo';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Desktop Collapsible Sidebar */}
        <aside
          aria-label="Primary navigation"
          className={cn(
            'ceramic-panel hidden shrink-0 border-r transition-[width] duration-200 lg:flex lg:flex-col',
            sidebarCollapsed ? 'w-20' : 'w-64 max-w-[260px]'
          )}
        >
          <div className="flex h-16 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/40 bg-primary text-primary-foreground shadow-sm">
                <Wind className="h-5 w-5" aria-hidden="true" />
              </div>
              {!sidebarCollapsed ? (
                <div className="min-w-0">
                  <span className="block truncate text-sm font-bold tracking-tight">
                    BreatheWise AI
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    Air Quality Monitor
                  </span>
                </div>
              ) : null}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={
                sidebarCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'
              }
              aria-expanded={!sidebarCollapsed}
              className="h-9 w-9 shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>

          <nav className="flex-1 space-y-1.5 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-150',
                      sidebarCollapsed && 'justify-center px-2',
                      isActive
                        ? 'tactile-key border border-primary/60 bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!sidebarCollapsed ? <span className="truncate">{item.label}</span> : null}
                </NavLink>
              );
            })}
          </nav>

          {!sidebarCollapsed ? (
            <div className="border-t p-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Activity className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Local-First Privacy</span>
              </div>
              <p className="mt-1">Household profiles and pledges stay in your browser.</p>
            </div>
          ) : null}
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="ceramic-panel sticky top-0 z-30 flex min-h-[64px] flex-wrap items-center justify-between gap-2 border-b px-3 py-2 sm:px-6">
            {/* Left: Brand (mobile) + Location Selector */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground lg:hidden">
                <Wind className="h-4 w-4" aria-hidden="true" />
              </div>

              <div className="flex min-w-0 items-center gap-1.5 rounded-xl border bg-background/80 px-2.5 py-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <label htmlFor="header-city-select" className="sr-only">
                  Select monitoring city
                </label>
                <select
                  id="header-city-select"
                  value={settings.customLocation ? '__custom__' : settings.selectedCityId}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') return;
                    updateSettings({
                      ...settings,
                      selectedCityId: e.target.value,
                      customLocation: null,
                    });
                  }}
                  className="max-w-[88px] truncate bg-transparent text-xs font-semibold text-foreground focus:outline-none sm:max-w-[200px] sm:text-sm"
                >
                  {settings.customLocation ? (
                    <option value="__custom__">{settings.customLocation.name}</option>
                  ) : null}
                  {CITY_PRESETS.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}, {city.country}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right: Status, Freshness, AQI Pill, Theme Toggle */}
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <StatusIndicator
                className="hidden md:inline-flex"
                label={isLive ? 'Live Sensor Feed' : 'Offline Demo'}
                tone={isLive ? 'good' : 'warning'}
              />

              {airQuality ? (
                <FreshnessIndicator
                  className="hidden xl:inline-flex"
                  updatedAt={airQuality.updatedAt}
                  isFetching={isFetching}
                  onRefresh={() => void refetch()}
                />
              ) : null}

              {airQuality ? (
                <AqiBadge
                  aqi={airQuality.aqi}
                  category={airQuality.category}
                  compactOnMobile
                  className="px-2.5 py-1 text-xs"
                />
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleTheme}
                aria-label={
                  settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
                }
                className="h-10 w-10 shrink-0 rounded-xl"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </header>

          <main
            id="main-content"
            className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-3 py-5 pb-24 sm:px-6 lg:py-6 lg:pb-8"
          >
            <OfflineBanner
              isOffline={!isOnline}
              isDemoMode={settings.dataMode === 'offline-demo'}
            />
            {updateAvailable ? (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/50 bg-secondary/70 px-4 py-2 text-xs font-medium"
              >
                <span>A new version of BreatheWise AI is ready.</span>
                <Button type="button" size="sm" onClick={applyUpdate}>
                  Update &amp; Reload
                </Button>
              </div>
            ) : null}
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="ceramic-panel fixed inset-x-0 bottom-0 z-40 border-t px-1 py-1 lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_PRIMARY_TABS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.shortLabel}</span>
              </NavLink>
            );
          })}

          <Dialog.Root open={moreSheetOpen} onOpenChange={setMoreSheetOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label="More navigation routes"
                className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted"
              >
                <MoreHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>More</span>
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
              <Dialog.Content className="ceramic-panel fixed inset-x-3 bottom-3 z-50 rounded-2xl border p-4 shadow-xl focus:outline-none">
                <div className="mb-3 flex items-center justify-between">
                  <Dialog.Title className="text-base font-semibold text-foreground">
                    All Tools & Settings
                  </Dialog.Title>
                  <Dialog.Close asChild>
                    <Button variant="ghost" size="icon" aria-label="Close navigation sheet">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Dialog.Close>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {MOBILE_MORE_TABS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMoreSheetOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium',
                            isActive
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'bg-background/70 text-foreground hover:bg-muted'
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </nav>
    </div>
  );
}
