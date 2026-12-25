import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Play, Plus, Trophy } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import {
  calculateOverallStreaks,
  getCategoryBreakdown,
  getDailySummary,
  getHeatmapData,
  getMotivationalMessage,
  getTrendSeries,
  getWeeklyComparison,
} from '../utils/analytics';
import { formatReadableDate } from '../utils/dates';
import { getEntry, isHabitCompletedOnDate, isHabitScheduledOnDate } from '../utils/streaks';
import type { Habit } from '../types/habit';
import { ProgressRing, ConcentricRings } from '../components/charts/ProgressRing';
import { WeeklyActivityChart } from '../components/charts/WeeklyActivityChart';
import { HabitHeatmap } from '../components/charts/HabitHeatmap';
import { TrendAreaChart } from '../components/charts/TrendAreaChart';
import { CategoryDonutChart } from '../components/charts/CategoryDonutChart';
import { AnimatedNumber } from '../components/charts/AnimatedNumber';
import { HabitCard } from '../components/HabitCard';

interface OverviewViewProps {
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
  onSelectDate: (dateKey: string) => void;
}

export function OverviewView({
  onNewHabit,
  onEditHabit,
  onRequestDelete,
  onSelectDate,
}: OverviewViewProps) {
  const {
    workspace,
    todayKey,
    setActiveRoute,
    enterDemoMode,
    loadAlgeriaPack,
    toggleHabitCompletion,
    incrementHabitProgress,
    setHabitProgress,
    updateEntryNote,
    togglePauseHabit,
    celebrationPulse,
  } = useHabits();

  const [heatmapView, setHeatmapView] = useState<'month' | 'year'>('month');
  const [habitFilter, setHabitFilter] = useState<'all' | 'todo' | 'done'>('all');

  const activeHabits = useMemo(
    () => workspace.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [workspace.habits]
  );

  const summary = useMemo(
    () => getDailySummary(activeHabits, workspace.records, todayKey),
    [activeHabits, workspace.records, todayKey]
  );

  const streaks = useMemo(
    () => calculateOverallStreaks(activeHabits, workspace.records, todayKey, 50),
    [activeHabits, workspace.records, todayKey]
  );

  const weekly = useMemo(
    () =>
      getWeeklyComparison(
        activeHabits,
        workspace.records,
        todayKey,
        workspace.settings.weekStartsOn
      ),
    [activeHabits, workspace.records, todayKey, workspace.settings.weekStartsOn]
  );

  const heatmap = useMemo(
    () => getHeatmapData(activeHabits, workspace.records, todayKey, 182),
    [activeHabits, workspace.records, todayKey]
  );

  const trend = useMemo(
    () =>
      getTrendSeries(
        activeHabits,
        workspace.records,
        todayKey,
        'daily',
        workspace.settings.weekStartsOn
      ),
    [activeHabits, workspace.records, todayKey, workspace.settings.weekStartsOn]
  );

  const categoryBreakdown = useMemo(
    () =>
      getCategoryBreakdown(
        activeHabits,
        workspace.categories,
        workspace.records,
        todayKey,
        30
      ),
    [activeHabits, workspace.categories, workspace.records, todayKey]
  );

  const todayHabits = useMemo(
    () => activeHabits.filter((h) => isHabitScheduledOnDate(h, todayKey) || h.paused),
    [activeHabits, todayKey]
  );

  const todoCount = useMemo(
    () =>
      todayHabits.filter(
        (h) => !h.paused && !isHabitCompletedOnDate(h, workspace.records, todayKey)
      ).length,
    [todayHabits, workspace.records, todayKey]
  );

  const doneCount = useMemo(
    () =>
      todayHabits.filter((h) => isHabitCompletedOnDate(h, workspace.records, todayKey)).length,
    [todayHabits, workspace.records, todayKey]
  );

  const visibleTodayHabits = useMemo(() => {
    if (habitFilter === 'todo') {
      return todayHabits.filter(
        (h) => !h.paused && !isHabitCompletedOnDate(h, workspace.records, todayKey)
      );
    }
    if (habitFilter === 'done') {
      return todayHabits.filter((h) => isHabitCompletedOnDate(h, workspace.records, todayKey));
    }
    return todayHabits;
  }, [todayHabits, habitFilter, workspace.records, todayKey]);

  const motivational = useMemo(
    () => getMotivationalMessage(summary, streaks.current),
    [summary, streaks.current]
  );

  // Polished empty state for a brand new personal workspace
  if (workspace.habits.length === 0) {
    return (
      <div className="py-10 sm:py-16 max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="card-surface rounded-[28px] p-8 sm:p-12 text-center"
        >
          <div className="flex justify-center mb-7">
            <ProgressRing
              percentage={0}
              size={132}
              strokeWidth={12}
              color="var(--accent)"
              secondaryColor="var(--accent-hover)"
              sublabel="Ready"
              id="empty-ring"
            />
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Build steady daily momentum
          </h2>
          <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed max-w-lg mx-auto">
            Track daily, weekly, quantity, and duration habits offline with clear streak calculations and interactive analytics. Start with your own first habit or load the Algeria study and lifestyle pack.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onNewHabit}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              Create First Habit
            </button>
            <button
              type="button"
              onClick={() => {
                loadAlgeriaPack('both');
                setActiveRoute('schedule');
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-medium border transition-colors"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--accent-secondary) 13%, transparent)',
                borderColor: 'color-mix(in srgb, var(--accent-secondary) 36%, transparent)',
                color: 'var(--info)',
              }}
            >
              Algeria Study & Life Pack
            </button>
            <button
              type="button"
              onClick={() => enterDemoMode(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl ui-control text-ink text-sm font-medium border ui-line transition-colors"
            >
              <Play className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
              Explore Demo Mode
            </button>
          </div>
          <p className="mt-5 text-xs text-ink-dim">
            All personal records stay locally in your browser. Demo data is stored separately.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Hero Daily Overview Card + Key Metrics */}
      <section
        aria-label="Daily overview"
        className="card-surface rounded-[26px] p-6 sm:p-8 relative overflow-hidden"
      >
        {/* Subtle celebration radial bloom on completion */}
        {celebrationPulse > 0 && (
          <motion.div
            key={celebrationPulse}
            initial={{ opacity: 0.35, scale: 0.7 }}
            animate={{ opacity: 0, scale: 1.4 }}
            transition={{ duration: 0.75, ease: 'easeOut' }}
            className="pointer-events-none absolute -left-20 -top-20 w-72 h-72 rounded-full blur-3xl"
            style={{ backgroundColor: 'var(--accent-soft)' }}
          />
        )}

        <div className="relative flex flex-col lg:flex-row lg:items-center gap-8">
          {/* Left: Ring + Headline */}
          <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-7 flex-1 min-w-0">
            <ProgressRing
              percentage={summary.percentage}
              size={156}
              strokeWidth={14}
              color="var(--accent)"
              secondaryColor="var(--accent-hover)"
              label="Today's completion"
              sublabel={`${summary.completed} of ${summary.totalDue}`}
              id="overview-hero-ring"
            />
            <div className="text-center sm:text-left min-w-0">
              <div className="text-xs font-medium text-ink-muted">
                {formatReadableDate(todayKey)}
              </div>
              <h2 className="mt-1.5 text-2xl sm:text-[28px] font-semibold text-ink tracking-tight">
                {summary.percentage === 100 && summary.totalDue > 0
                  ? 'All goals reached today'
                  : summary.completed > 0
                  ? 'Making steady progress'
                  : 'Ready when you are'}
              </h2>
              {workspace.settings.showMotivationalNote && (
                <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-md">
                  {motivational}
                </p>
              )}
            </div>
          </div>

          {/* Right: Quiet hairline-separated metric strip */}
          <div className="grid grid-cols-3 gap-4 sm:gap-6 lg:pl-8 lg:border-l ui-line shrink-0">
            <div className="text-center sm:text-left">
              <div className="text-xs text-ink-muted flex items-center justify-center sm:justify-start gap-1.5">
                <Flame className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} />
                <span>Current</span>
              </div>
              <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-semibold text-ink tabular-nums">
                <AnimatedNumber value={streaks.current} suffix="d" />
              </div>
              <div className="text-[11px] text-ink-dim">streak</div>
            </div>

            <div className="text-center sm:text-left">
              <div className="text-xs text-ink-muted flex items-center justify-center sm:justify-start gap-1.5">
                <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--info)' }} />
                <span>Best</span>
              </div>
              <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-semibold text-ink tabular-nums">
                <AnimatedNumber value={streaks.best} suffix="d" />
              </div>
              <div className="text-[11px] text-ink-dim">record</div>
            </div>

            <div className="text-center sm:text-left">
              <div className="text-xs text-ink-muted">This Week</div>
              <div className="mt-1.5 font-mono text-2xl sm:text-[26px] font-semibold text-ink tabular-nums">
                <AnimatedNumber value={weekly.currentWeekRate} suffix="%" />
              </div>
              <div
                className="text-[11px] tabular-nums font-medium"
                style={{
                  color:
                    weekly.delta > 0
                      ? 'var(--positive)'
                      : weekly.delta < 0
                      ? 'var(--warning)'
                      : 'var(--ink-dim)',
                }}
              >
                {weekly.delta > 0 ? `+${weekly.delta}%` : weekly.delta < 0 ? `${weekly.delta}%` : 'Even'} vs prev
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Weekly Activity + Concentric Category Rings */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card-surface rounded-[24px] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-ink">Weekly Activity</h3>
            <span className="text-xs text-ink-dim">vs. previous week</span>
          </div>
          <WeeklyActivityChart
            days={weekly.days}
            currentWeekRate={weekly.currentWeekRate}
            previousWeekRate={weekly.previousWeekRate}
            delta={weekly.delta}
          />
        </div>

        <div className="lg:col-span-5 card-surface rounded-[24px] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-ink">Category Rings</h3>
            <span className="text-xs text-ink-dim">Last 30 days</span>
          </div>
          <ConcentricRings
            items={categoryBreakdown.map((c) => ({
              id: c.categoryId,
              name: c.name,
              color: c.color,
              rate: c.rate,
              completed: c.completed,
              scheduled: c.scheduled,
            }))}
            size={220}
          />
        </div>
      </section>

      {/* Row 3: Today's Habits list */}
      <section aria-label="Today's habits" className="space-y-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Today’s Habits</h2>
              <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                {summary.totalDue > 0 && summary.completed === summary.totalDue
                  ? 'All daily habits completed — nice work'
                  : `${summary.completed} of ${summary.totalDue} daily habits completed`}
                {summary.bonusCompleted > 0 ? ` · ${summary.bonusCompleted} weekly goal done` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('today')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
            >
              Focus view
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {summary.totalDue > 0 && (
            <div
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--ring-track)' }}
            >
              <motion.div
                initial={false}
                animate={{ scaleX: summary.percentage / 100 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full rounded-full"
                style={{
                  transformOrigin: 'left',
                  background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent-hover) 100%)',
                }}
              />
            </div>
          )}
          {todayHabits.length > 0 && (
            <div
              role="group"
              aria-label="Filter today's habits"
              className="inline-flex items-center gap-1 p-1 rounded-xl border ui-line"
              style={{ backgroundColor: 'var(--bg-control)' }}
            >
              {(
                [
                  { id: 'all', label: `All (${todayHabits.length})` },
                  { id: 'todo', label: `To do (${todoCount})` },
                  { id: 'done', label: `Done (${doneCount})` },
                ] as const
              ).map((tab) => {
                const active = habitFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHabitFilter(tab.id)}
                    className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="overview-filter-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-lg border ui-line shadow-sm"
                        style={{ backgroundColor: 'var(--bg-panel)' }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {todayHabits.length === 0 ? (
          <div className="card-surface rounded-[22px] p-8 text-center text-sm text-ink-muted">
            No habits scheduled for today. Enjoy your rest day or manage schedules in All Habits.
          </div>
        ) : visibleTodayHabits.length === 0 ? (
          <div className="card-surface rounded-[22px] p-7 text-center space-y-3">
            <p className="text-sm text-ink-muted">
              {habitFilter === 'todo'
                ? 'Everything due today is done — nice work!'
                : 'No completed habits yet today. Check one off to start your momentum.'}
            </p>
            <button
              type="button"
              onClick={() => setHabitFilter('all')}
              className="px-4 py-1.5 rounded-xl ui-control border ui-line text-xs font-medium text-ink"
            >
              Show all ({todayHabits.length})
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleTodayHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                category={workspace.categories.find((c) => c.id === habit.categoryId)}
                entry={getEntry(workspace.records, habit.id, todayKey)}
                dateKey={todayKey}
                records={workspace.records}
                weekStartsOn={workspace.settings.weekStartsOn}
                compact={workspace.settings.compactCards}
                onToggle={() => toggleHabitCompletion(habit.id, todayKey)}
                onIncrement={(delta) => incrementHabitProgress(habit.id, todayKey, delta)}
                onSetValue={(val) => setHabitProgress(habit.id, todayKey, val)}
                onSaveNote={(note) => updateEntryNote(habit.id, todayKey, note)}
                onEdit={() => onEditHabit(habit)}
                onDelete={() => onRequestDelete(habit)}
                onTogglePause={() => togglePauseHabit(habit.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Row 4: Trend Chart + Heatmap + Donut */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card-surface rounded-[24px] p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-ink">14-Day Completion Trend</h3>
            <button
              type="button"
              onClick={() => setActiveRoute('analytics')}
              className="text-xs font-medium hover:opacity-80 transition-opacity"
              style={{ color: 'var(--info)' }}
            >
              Deep analytics
            </button>
          </div>
          <TrendAreaChart
            points={trend}
            accentColor="var(--accent-secondary)"
            height={212}
            id="overview-trend"
          />
        </div>

        <div className="lg:col-span-5 card-surface rounded-[24px] p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-ink">Consistency Heatmap</h3>
          </div>
          <HabitHeatmap
            cells={heatmap}
            view={heatmapView}
            onViewChange={setHeatmapView}
            onSelectDate={onSelectDate}
            compact
          />
        </div>
      </section>

      <section className="card-surface rounded-[24px] p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-ink">Completion Share by Category</h3>
          <span className="text-xs text-ink-dim">Last 30 days</span>
        </div>
        <CategoryDonutChart items={categoryBreakdown} />
      </section>
    </div>
  );
}
