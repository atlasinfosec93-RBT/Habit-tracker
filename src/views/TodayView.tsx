import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { getDailySummary } from '../utils/analytics';
import { addDays, formatReadableDate, getTrailingDates, getWeekday, WEEKDAY_SHORT } from '../utils/dates';
import { getEntry, isHabitCompletedOnDate, isHabitScheduledOnDate } from '../utils/streaks';
import type { Habit } from '../types/habit';
import { HabitCard } from '../components/HabitCard';
import { ProgressRing } from '../components/charts/ProgressRing';

type TodayFilter = 'all' | 'remaining' | 'completed' | 'weekly';

interface TodayViewProps {
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

export function TodayView({ onNewHabit, onEditHabit, onRequestDelete }: TodayViewProps) {
  const {
    workspace,
    todayKey,
    toggleHabitCompletion,
    incrementHabitProgress,
    setHabitProgress,
    updateEntryNote,
    togglePauseHabit,
  } = useHabits();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [filter, setFilter] = useState<TodayFilter>('all');

  const recentDates = useMemo(() => getTrailingDates(todayKey, 7), [todayKey]);

  const activeHabits = useMemo(
    () => workspace.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [workspace.habits]
  );

  const summary = useMemo(
    () => getDailySummary(activeHabits, workspace.records, selectedDate),
    [activeHabits, workspace.records, selectedDate]
  );

  const filteredHabits = useMemo(() => {
    const due = activeHabits.filter(
      (h) => isHabitScheduledOnDate(h, selectedDate) || (h.paused && selectedDate === todayKey)
    );
    return due.filter((h) => {
      const done = isHabitCompletedOnDate(h, workspace.records, selectedDate);
      if (filter === 'remaining') return !done && !h.paused;
      if (filter === 'completed') return done;
      if (filter === 'weekly') return h.schedule.type === 'weekly';
      return true;
    });
  }, [activeHabits, selectedDate, todayKey, workspace.records, filter]);

  return (
    <div className="space-y-6">
      {/* Horizontal 7-day date strip */}
      <div className="card-surface rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <ProgressRing
            percentage={summary.percentage}
            size={76}
            strokeWidth={8}
            color="var(--accent)"
            secondaryColor="var(--accent-hover)"
            id="today-ring"
            sublabel={`${summary.completed}/${summary.totalDue}`}
          />
          <div>
            <h2 className="text-lg font-semibold text-ink">
              {selectedDate === todayKey
                ? 'Today'
                : selectedDate === addDays(todayKey, -1)
                ? 'Yesterday'
                : formatReadableDate(selectedDate)}
            </h2>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              {summary.totalDue === 0
                ? 'No daily habits scheduled'
                : `${summary.totalDue - summary.completed} remaining · ${summary.percentage}% complete`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Select recent date">
          {recentDates.map((dk) => {
            const active = dk === selectedDate;
            const s = getDailySummary(activeHabits, workspace.records, dk);
            const dayNum = Number(dk.slice(8, 10));
            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSelectedDate(dk)}
                aria-pressed={active}
                className={`relative px-2 py-2.5 rounded-2xl flex flex-col items-center gap-1 transition-colors min-w-[42px] ${
                  active ? 'text-accent-fg' : 'ui-control'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="today-date-active"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-2xl bg-accent shadow-md"
                  />
                )}
                <span className="relative z-10 text-[10px] font-medium">
                  {WEEKDAY_SHORT[getWeekday(dk)]}
                </span>
                <span className={`relative z-10 font-mono text-sm font-semibold tabular-nums ${active ? '' : 'text-ink'}`}>
                  {dayNum}
                </span>
                <span
                  className="relative z-10 w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: active
                      ? s.percentage === 100
                        ? 'var(--accent-fg)'
                        : 'color-mix(in srgb, var(--accent-fg) 42%, transparent)'
                      : s.percentage === 100 && s.totalDue > 0
                      ? 'var(--accent)'
                      : s.completed > 0
                      ? 'var(--accent-secondary)'
                      : 'var(--ring-track)',
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl border ui-line"
          style={{ backgroundColor: 'var(--bg-control)' }}
        >
          {(
            [
              { id: 'all', label: 'All Scheduled' },
              { id: 'remaining', label: 'Remaining' },
              { id: 'completed', label: 'Completed' },
              { id: 'weekly', label: 'Weekly Goals' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="today-filter-pill"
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

        <span className="text-xs text-ink-dim tabular-nums">
          Showing {filteredHabits.length} {filteredHabits.length === 1 ? 'habit' : 'habits'}
        </span>
      </div>

      {/* Habit cards */}
      {filteredHabits.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="card-surface rounded-[24px] p-10 text-center space-y-4"
        >
          <p className="text-sm text-ink-muted">
            {activeHabits.length === 0
              ? 'You have not created any habits yet.'
              : filter === 'remaining'
              ? 'Everything remaining for this day is checked off.'
              : 'No habits match this filter for the selected day.'}
          </p>
          {activeHabits.length === 0 && (
            <button
              type="button"
              onClick={onNewHabit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Create First Habit
            </button>
          )}
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              category={workspace.categories.find((c) => c.id === habit.categoryId)}
              entry={getEntry(workspace.records, habit.id, selectedDate)}
              dateKey={selectedDate}
              records={workspace.records}
              weekStartsOn={workspace.settings.weekStartsOn}
              compact={workspace.settings.compactCards}
              onToggle={() => toggleHabitCompletion(habit.id, selectedDate)}
              onIncrement={(delta) => incrementHabitProgress(habit.id, selectedDate, delta)}
              onSetValue={(val) => setHabitProgress(habit.id, selectedDate, val)}
              onSaveNote={(note) => updateEntryNote(habit.id, selectedDate, note)}
              onEdit={() => onEditHabit(habit)}
              onDelete={() => onRequestDelete(habit)}
              onTogglePause={() => togglePauseHabit(habit.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
