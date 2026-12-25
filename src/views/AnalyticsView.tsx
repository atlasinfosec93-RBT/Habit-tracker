import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Lightbulb, Play, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import type { TrendGranularity } from '../types/habit';
import {
  calculateOverallStreaks,
  generateInsights,
  getCategoryBreakdown,
  getHabitConsistencyStats,
  getHeatmapData,
  getPeriodCompletionRate,
  getTrendSeries,
  getWeekdayPerformance,
} from '../utils/analytics';
import { addDays, getTrailingDates } from '../utils/dates';
import { getHabitIcon } from '../utils/icons';
import { TrendAreaChart } from '../components/charts/TrendAreaChart';
import { HabitHeatmap } from '../components/charts/HabitHeatmap';
import { CategoryDonutChart } from '../components/charts/CategoryDonutChart';
import { AnimatedNumber } from '../components/charts/AnimatedNumber';

interface AnalyticsViewProps {
  onNewHabit: () => void;
  onSelectDate: (dateKey: string) => void;
}

export function AnalyticsView({ onNewHabit, onSelectDate }: AnalyticsViewProps) {
  const { workspace, todayKey, enterDemoMode } = useHabits();
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');
  const [heatmapView, setHeatmapView] = useState<'month' | 'year'>('year');

  const activeHabits = useMemo(
    () => workspace.habits.filter((h) => !h.archived),
    [workspace.habits]
  );

  const last30 = useMemo(() => getTrailingDates(todayKey, 30), [todayKey]);
  const prev30 = useMemo(() => getTrailingDates(addDays(todayKey, -30), 30), [todayKey]);

  const current30Stats = useMemo(
    () => getPeriodCompletionRate(activeHabits, workspace.records, last30, todayKey),
    [activeHabits, workspace.records, last30, todayKey]
  );

  const prev30Stats = useMemo(
    () => getPeriodCompletionRate(activeHabits, workspace.records, prev30, todayKey),
    [activeHabits, workspace.records, prev30, todayKey]
  );

  const delta30 = prev30Stats.scheduled > 0 ? current30Stats.rate - prev30Stats.rate : 0;

  const streaks = useMemo(
    () => calculateOverallStreaks(activeHabits, workspace.records, todayKey, 50),
    [activeHabits, workspace.records, todayKey]
  );

  const habitStats = useMemo(
    () =>
      getHabitConsistencyStats(
        activeHabits,
        workspace.records,
        todayKey,
        30,
        workspace.settings.weekStartsOn
      ).sort((a, b) => b.rate - a.rate),
    [activeHabits, workspace.records, todayKey, workspace.settings.weekStartsOn]
  );

  const mostConsistent = habitStats.slice(0, 5);
  const mostMissed = useMemo(
    () => [...habitStats].filter((s) => s.missed > 0).sort((a, b) => b.missed - a.missed).slice(0, 5),
    [habitStats]
  );

  const weekdayStats = useMemo(
    () => getWeekdayPerformance(activeHabits, workspace.records, todayKey, 56),
    [activeHabits, workspace.records, todayKey]
  );

  const bestWeekday = useMemo(() => {
    const eligible = weekdayStats.filter((w) => w.scheduled > 0);
    if (eligible.length === 0) return null;
    return [...eligible].sort((a, b) => b.rate - a.rate)[0];
  }, [weekdayStats]);

  const trend = useMemo(
    () =>
      getTrendSeries(
        activeHabits,
        workspace.records,
        todayKey,
        granularity,
        workspace.settings.weekStartsOn
      ),
    [activeHabits, workspace.records, todayKey, granularity, workspace.settings.weekStartsOn]
  );

  const heatmap = useMemo(
    () => getHeatmapData(activeHabits, workspace.records, todayKey, 182),
    [activeHabits, workspace.records, todayKey]
  );

  const categories = useMemo(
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

  const insights = useMemo(
    () =>
      generateInsights(
        activeHabits,
        workspace.categories,
        workspace.records,
        todayKey,
        workspace.settings.weekStartsOn
      ),
    [activeHabits, workspace.categories, workspace.records, todayKey, workspace.settings.weekStartsOn]
  );

  if (activeHabits.length === 0) {
    return (
      <div className="card-surface rounded-[26px] p-10 sm:p-14 text-center max-w-xl mx-auto mt-8 space-y-5">
        <h2 className="text-xl font-semibold text-ink">Analytics appear once you log habits</h2>
        <p className="text-sm text-ink-muted leading-relaxed">
          All statistics, weekday patterns, and observations are computed exclusively from real recorded history. Create a habit or explore Demo Mode to preview the full analytics suite.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onNewHabit}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create First Habit
          </button>
          <button
            type="button"
            onClick={() => enterDemoMode(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ui-control text-ink text-sm font-medium border ui-line"
          >
            <Play className="w-3.5 h-3.5" style={{ color: 'var(--info)' }} />
            Preview Demo Data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface rounded-[22px] p-5">
          <div className="text-xs text-ink-muted">30-Day Consistency</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums">
            <AnimatedNumber value={current30Stats.rate} suffix="%" />
          </div>
          <div
            className="mt-1 text-xs tabular-nums font-medium"
            style={{
              color:
                prev30Stats.scheduled === 0
                  ? 'var(--ink-dim)'
                  : delta30 > 0
                  ? 'var(--positive)'
                  : delta30 < 0
                  ? 'var(--warning)'
                  : 'var(--ink-muted)',
            }}
          >
            {prev30Stats.scheduled === 0
              ? 'First period tracked'
              : `${delta30 > 0 ? '+' : ''}${delta30}% vs prior 30d`}
          </div>
        </div>

        <div className="card-surface rounded-[22px] p-5">
          <div className="text-xs text-ink-muted">Completions (30d)</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums">
            <AnimatedNumber value={current30Stats.completed} />
          </div>
          <div className="mt-1 text-xs text-ink-dim font-mono tabular-nums">
            of {current30Stats.scheduled} scheduled
          </div>
        </div>

        <div className="card-surface rounded-[22px] p-5">
          <div className="text-xs text-ink-muted">Active / Best Streak</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-ink tabular-nums flex items-baseline gap-2">
            <span>{streaks.current}d</span>
            <span className="text-base font-normal text-ink-dim">/ {streaks.best}d</span>
          </div>
          <div className="mt-1 text-xs text-ink-dim">Days at ≥ 50% completion</div>
        </div>

        <div className="card-surface rounded-[22px] p-5">
          <div className="text-xs text-ink-muted">Best Performing Day</div>
          <div className="mt-2 text-2xl sm:text-[26px] font-semibold text-ink tracking-tight">
            {bestWeekday ? bestWeekday.longLabel : '—'}
          </div>
          <div className="mt-1 text-xs text-ink-dim font-mono tabular-nums">
            {bestWeekday ? `${bestWeekday.rate}% completion rate` : 'Need more logs'}
          </div>
        </div>
      </section>

      {/* Insights Engine */}
      <section className="card-surface rounded-[24px] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-semibold text-ink">Observations from Your Data</h2>
          </div>
          <span className="text-xs text-ink-dim">Evidence-backed only</span>
        </div>

        {insights.length === 0 ? (
          <p className="text-sm text-ink-muted py-4">
            Keep logging habits for a couple of weeks. Observations will unlock automatically once enough real history exists to support accurate comparisons.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="p-4 rounded-[18px] border ui-line flex flex-col justify-between gap-2.5"
                style={{ backgroundColor: 'var(--bg-control)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-ink leading-snug">{ins.title}</p>
                  {ins.metric && (
                    <span
                      className="font-mono text-xs font-semibold tabular-nums shrink-0"
                      style={{
                        color:
                          ins.tone === 'emerald'
                            ? 'var(--positive)'
                            : ins.tone === 'blue'
                            ? 'var(--info)'
                            : ins.tone === 'amber'
                            ? 'var(--warning)'
                            : 'var(--ink-muted)',
                      }}
                    >
                      {ins.metric}
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">{ins.detail}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Trend Chart with granularity filters */}
      <section className="card-surface rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-ink">Completion Trend</h2>
          <div
            className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border ui-line"
            style={{ backgroundColor: 'var(--bg-control)' }}
          >
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                  granularity === g ? 'ui-control-active' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <TrendAreaChart
          points={trend}
          accentColor={granularity === 'daily' ? 'var(--accent)' : 'var(--accent-secondary)'}
          height={240}
          id={`analytics-trend-${granularity}`}
        />
      </section>

      {/* Heatmap */}
      <section className="card-surface rounded-[24px] p-6">
        <h2 className="text-base font-semibold text-ink mb-4">Contribution Heatmap</h2>
        <HabitHeatmap
          cells={heatmap}
          view={heatmapView}
          onViewChange={setHeatmapView}
          onSelectDate={onSelectDate}
        />
      </section>

      {/* Weekday Performance + Category Donut */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 card-surface rounded-[24px] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-ink">Day of Week Performance</h2>
            <span className="text-xs text-ink-dim">Last 8 weeks</span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-44">
            {weekdayStats.map((d) => {
              const isBest = bestWeekday?.dayIndex === d.dayIndex && d.rate > 0;
              return (
                <div key={d.dayIndex} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                    {d.scheduled > 0 ? `${d.rate}%` : '—'}
                  </span>
                  <div className="w-full max-w-[34px] h-[116px] flex items-end justify-center">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.48, delay: d.dayIndex * 0.04 }}
                      style={{
                        height: `${Math.max(d.rate > 0 ? 8 : 3, d.rate)}%`,
                        transformOrigin: 'bottom',
                        background: isBest
                          ? 'linear-gradient(180deg, var(--bar-today-top) 0%, var(--bar-today-bot) 100%)'
                          : 'linear-gradient(180deg, var(--bar-day-top) 0%, var(--bar-day-bot) 100%)',
                        opacity: isBest ? 1 : 0.65,
                      }}
                      className="w-full rounded-full"
                    />
                  </div>
                  <span
                    className="text-xs font-medium"
                    style={{ color: isBest ? 'var(--accent)' : 'var(--ink-muted)' }}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 card-surface rounded-[24px] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-ink">Category Performance</h2>
            <span className="text-xs text-ink-dim">Last 30 days</span>
          </div>
          <CategoryDonutChart items={categories} />
        </div>
      </section>

      {/* Most Consistent vs Most Missed */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface rounded-[24px] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color: 'var(--positive)' }} />
            <h2 className="text-base font-semibold text-ink">Most Consistent Habits</h2>
          </div>
          <div className="space-y-3">
            {mostConsistent.map((stat) => {
              const Icon = getHabitIcon(stat.habit.icon);
              return (
                <div key={stat.habit.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" style={{ color: stat.habit.color }} />
                      <span className="text-ink truncate">{stat.habit.name}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums shrink-0">
                      <span className="text-ink-dim inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" style={{ color: 'var(--warning)' }} />
                        {stat.currentStreak}
                      </span>
                      <span className="text-ink font-semibold w-9 text-right">{stat.rate}%</span>
                    </div>
                  </div>
                  <div
                    className="h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--ring-track)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${stat.rate}%`, backgroundColor: stat.habit.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-surface rounded-[24px] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4" style={{ color: 'var(--warning)' }} />
            <h2 className="text-base font-semibold text-ink">Most Frequently Missed</h2>
          </div>
          {mostMissed.length === 0 ? (
            <p className="text-sm text-ink-muted py-4">No missed scheduled habits in the last 30 days.</p>
          ) : (
            <div className="space-y-3">
              {mostMissed.map((stat) => {
                const Icon = getHabitIcon(stat.habit.icon);
                return (
                  <div key={stat.habit.id} className="flex items-center justify-between gap-3 py-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" style={{ color: stat.habit.color }} />
                      <span className="text-sm text-ink truncate">{stat.habit.name}</span>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums shrink-0">
                      <span className="font-medium" style={{ color: 'var(--warning)' }}>
                        {stat.missed} missed
                      </span>
                      <span className="text-ink-dim"> · {stat.rate}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
