import { useEffect, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Flower2,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import type { NavRoute, ThemeMode } from '../types/habit';
import { useHabits } from '../context/HabitContext';
import { formatReadableDate } from '../utils/dates';

interface NavItem {
  id: NavRoute;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: CheckSquare },
  { id: 'schedule', label: 'Study Schedule', shortLabel: 'Study', icon: BookOpen },
  { id: 'recap', label: '9-Day Recap', shortLabel: '9-Day', icon: CalendarRange },
  { id: 'lifestyle', label: 'Lifestyle', shortLabel: 'Life', icon: Sun },
  { id: 'habits', label: 'All Habits', shortLabel: 'Habits', icon: ListChecks },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Cal', icon: CalendarDays },
  { id: 'categories', label: 'Categories', shortLabel: 'Groups', icon: FolderKanban },
  { id: 'settings', label: 'Settings', shortLabel: 'Setup', icon: Settings },
];

const MOBILE_NAV_IDS: NavRoute[] = ['overview', 'today', 'schedule', 'recap', 'lifestyle'];
const MOBILE_MORE_IDS: NavRoute[] = ['habits', 'analytics', 'calendar', 'categories', 'settings'];

interface AppShellProps {
  children: ReactNode;
  onNewHabit: () => void;
}

export function AppShell({ children, onNewHabit }: AppShellProps) {
  const {
    workspace,
    updateSettings,
    activeRoute,
    setActiveRoute,
    todayKey,
    isDemoMode,
    exitDemoMode,
    storageCorrupted,
    storageError,
    clearStorageCorruptionNotice,
    toast,
    dismissToast,
  } = useHabits();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const themeMode: ThemeMode = workspace.settings.themeMode ?? 'tactical';
  const currentNav = NAV_ITEMS.find((i) => i.id === activeRoute) ?? NAV_ITEMS[0];
  const mobileItems = MOBILE_NAV_IDS.map((id) => NAV_ITEMS.find((i) => i.id === id)!);
  const mobileMoreItems = MOBILE_MORE_IDS.map((id) => NAV_ITEMS.find((i) => i.id === id)!);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const handleSetTheme = (mode: ThemeMode) => {
    if (mode !== themeMode) {
      updateSettings({ themeMode: mode });
    }
  };

  return (
    <div className="min-h-dvh flex bg-obsidian text-ink relative isolate">
      {/* Subtle GPU-composited living silk ambiance */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="ambient-orb-a absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full blur-[110px]"
          style={{
            backgroundColor: 'var(--accent)',
            opacity: themeMode === 'cozy' ? 0.14 : 0.065,
          }}
        />
        <div
          className="ambient-orb-b absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full blur-[120px]"
          style={{
            backgroundColor: 'var(--accent-secondary)',
            opacity: themeMode === 'cozy' ? 0.13 : 0.055,
          }}
        />
      </div>

      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 sticky top-0 h-dvh border-r ui-line transition-[width] duration-250 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[244px]'
        }`}
        style={{ backgroundColor: 'var(--bg-sidebar)' }}
      >
        {/* Brand row */}
        <div
          className={`h-16 flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-5'
          } border-b ui-line`}
        >
          {!collapsed && (
            <button
              type="button"
              onClick={() => setActiveRoute('overview')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
            >
              <span
                className="w-7 h-7 rounded-[9px] flex items-center justify-center shadow-sm"
                style={{
                  background:
                    'linear-gradient(135deg, var(--accent) 0%, var(--accent-secondary) 100%)',
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-fg)' }}
                />
              </span>
              <span className="text-[16px] font-semibold tracking-tight text-ink">Cadence</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation links */}
        <nav aria-label="Main navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRoute(item.id)}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`relative w-full flex items-center ${
                  collapsed ? 'justify-center px-0' : 'px-3.5'
                } py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-xl border ui-line"
                    style={{ backgroundColor: 'var(--bg-control-active)' }}
                  />
                )}
                <Icon
                  className="relative z-10 w-[18px] h-[18px] shrink-0"
                  style={active ? { color: 'var(--accent)' } : undefined}
                  strokeWidth={active ? 2.1 : 1.75}
                />
                {!collapsed && <span className="relative z-10 ml-3">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom utility action */}
        <div className="p-3 border-t ui-line">
          <button
            type="button"
            onClick={() => (isDemoMode ? exitDemoMode() : setActiveRoute('settings'))}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3.5'
            } py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors whitespace-nowrap`}
            title={isDemoMode ? 'Exit Demo Mode' : 'Workspace settings & backup'}
          >
            {collapsed ? (
              <Settings className="w-4 h-4 text-ink-dim" />
            ) : (
              <>
                <span>{isDemoMode ? 'Demo workspace' : 'Offline workspace'}</span>
                <span style={{ color: isDemoMode ? 'var(--info)' : 'var(--ink-dim)' }}>
                  {isDemoMode ? 'Exit' : 'Backup'}
                </span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main viewport column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact sticky top bar */}
        <header
          className="sticky top-0 z-30 h-14 md:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 backdrop-blur-md border-b ui-line"
          style={{ backgroundColor: 'var(--bg-header)' }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span
              className="md:hidden w-6 h-6 rounded-[7px] flex items-center justify-center shrink-0"
              style={{
                background:
                  'linear-gradient(135deg, var(--accent) 0%, var(--accent-secondary) 100%)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--accent-fg)' }}
              />
            </span>
            <h1 className="text-sm sm:text-lg font-semibold text-ink truncate">
              {currentNav.label}
            </h1>
            <span className="hidden lg:inline text-sm text-ink-dim" aria-hidden="true">
              ·
            </span>
            <span className="hidden lg:inline text-sm text-ink-muted whitespace-nowrap">
              {formatReadableDate(todayKey)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Compact 1-click Tactical / Cozy theme mode switcher */}
            <div
              role="group"
              aria-label="Theme mode"
              className="inline-flex items-center p-0.5 rounded-xl border ui-line shrink-0"
              style={{ backgroundColor: 'var(--bg-control)' }}
            >
              <button
                type="button"
                onClick={() => handleSetTheme('tactical')}
                aria-pressed={themeMode === 'tactical'}
                aria-label="Tactical mode"
                title="Tactical mode — dark serious focus"
                className={`relative inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-[10px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  themeMode === 'tactical' ? 'text-ink' : 'text-ink-dim hover:text-ink-muted'
                }`}
              >
                {themeMode === 'tactical' && (
                  <motion.span
                    layoutId="theme-toggle-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className="absolute inset-0 rounded-[10px] shadow-sm"
                    style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)' }}
                  />
                )}
                <Shield className="relative z-10 w-3.5 h-3.5" style={themeMode === 'tactical' ? { color: 'var(--accent)' } : undefined} />
                <span className="relative z-10 hidden sm:inline">Tactical</span>
              </button>

              <button
                type="button"
                onClick={() => handleSetTheme('cozy')}
                aria-pressed={themeMode === 'cozy'}
                aria-label="Cozy mode"
                title="Cozy mode — warm rose-silk aesthetic"
                className={`relative inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-[10px] text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  themeMode === 'cozy' ? 'text-ink' : 'text-ink-dim hover:text-ink-muted'
                }`}
              >
                {themeMode === 'cozy' && (
                  <motion.span
                    layoutId="theme-toggle-pill"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className="absolute inset-0 rounded-[10px] shadow-sm"
                    style={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-subtle)' }}
                  />
                )}
                <Flower2 className="relative z-10 w-3.5 h-3.5" style={themeMode === 'cozy' ? { color: 'var(--accent)' } : undefined} />
                <span className="relative z-10 hidden sm:inline">Cozy</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onNewHabit}
              aria-label="New habit"
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span className="hidden sm:inline">New Habit</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open more navigation"
              className="md:hidden w-9 h-9 rounded-xl ui-control flex items-center justify-center shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Demo mode notice bar — single compact line on mobile to preserve screen space */}
        {isDemoMode && (
          <div
            className="px-4 sm:px-6 lg:px-8 py-2 border-b ui-line flex items-center justify-between gap-3 text-xs"
            style={{ backgroundColor: 'var(--bg-demo-bar)', color: 'var(--ink-demo)' }}
          >
            <span className="truncate">
              <span className="sm:hidden">Demo Mode · isolated preview</span>
              <span className="hidden sm:inline">
                Previewing Demo Mode — changes are isolated from your personal data.
              </span>
            </span>
            <button
              type="button"
              onClick={exitDemoMode}
              className="font-semibold underline underline-offset-4 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
              style={{ color: 'var(--ink-demo)' }}
            >
              <span className="sm:hidden">Exit</span>
              <span className="hidden sm:inline">Exit Demo Mode</span>
            </button>
          </div>
        )}

        {/* Corrupt storage recovery notice */}
        {storageCorrupted && (
          <div
            role="alert"
            className="px-4 sm:px-6 lg:px-8 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--warning) 12%, transparent)',
              borderColor: 'color-mix(in srgb, var(--warning) 28%, transparent)',
              color: 'var(--warning)',
            }}
          >
            <span>
              {storageError ?? 'Previously saved data looked corrupted.'} Started safely with a fresh workspace.
            </span>
            <button
              type="button"
              onClick={clearStorageCorruptionNotice}
              className="font-medium underline underline-offset-4 hover:opacity-80"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Content container */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-28 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile floating frosted glass dock */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-3 bottom-dock-safe z-40 mx-auto max-w-md rounded-[24px] floating-dock grid grid-cols-5 items-center p-1.5"
      >
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setActiveRoute(item.id)}
              aria-current={active ? 'page' : undefined}
              className="relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[18px] transition-colors"
              style={{ color: active ? 'var(--accent)' : 'var(--ink-dim)' }}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.85 }}
                  className="absolute inset-0 rounded-[18px]"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    border: '1px solid color-mix(in srgb, var(--accent) 28%, transparent)',
                  }}
                />
              )}
              <Icon className="relative z-10 w-[19px] h-[19px]" strokeWidth={active ? 2.3 : 1.75} />
              <span className={`relative z-10 text-[10px] tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                {item.shortLabel}
              </span>
            </motion.button>
          );
        })}
      </nav>

      {/* Mobile More Navigation Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-label="More views">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 backdrop-blur-sm"
              style={{ backgroundColor: 'var(--bg-backdrop)' }}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full rounded-t-[28px] ui-panel border-t ui-line px-5 pt-3 pb-safe space-y-2 shadow-2xl"
            >
              <div className="flex justify-center pb-1" aria-hidden="true">
                <span
                  className="w-10 h-1 rounded-full"
                  style={{ backgroundColor: 'var(--border-strong)' }}
                />
              </div>
              <div className="flex items-center justify-between pb-2">
                <span className="text-sm font-semibold text-ink">More Views</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {mobileMoreItems.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setActiveRoute(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-medium ${
                      active ? 'ui-control-active' : 'text-ink hover:bg-surface-hover'
                    }`}
                    style={active ? { color: 'var(--accent)' } : undefined}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                    <span>{item.label}</span>
                  </motion.button>
                );
              })}
              {/* Quick workspace status footer inside sheet */}
              <div className="pt-2 mt-2 border-t ui-line flex items-center justify-between px-1 pb-2 text-xs text-ink-muted">
                <span>{isDemoMode ? 'Previewing Demo Mode' : 'Saved offline on this device'}</span>
                {isDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      exitDemoMode();
                      setMobileMenuOpen(false);
                    }}
                    className="font-semibold underline underline-offset-4"
                    style={{ color: 'var(--info)' }}
                  >
                    Exit Demo
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Subtle toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 flex items-center justify-between sm:justify-start gap-3 px-4 py-3 rounded-2xl border ui-line shadow-2xl text-sm text-ink backdrop-blur-xl"
            style={{ backgroundColor: 'color-mix(in srgb, var(--bg-tooltip) 92%, transparent)' }}
          >
            <span className="truncate">{toast.text}</span>
            <div className="flex items-center gap-2 shrink-0">
              {toast.action && (
                <button
                  type="button"
                  onClick={toast.action.onClick}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  {toast.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="text-ink-dim hover:text-ink p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
