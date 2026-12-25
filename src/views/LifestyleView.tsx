import { useMemo } from 'react';
import { Plus, Sun } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import type { Habit } from '../types/habit';
import { classifyHabitGroup } from '../utils/recap';
import { getEntry, isHabitCompletedOnDate, isHabitScheduledOnDate } from '../utils/streaks';
import { getTrailingDates } from '../utils/dates';
import { HabitCard } from '../components/HabitCard';
import { ProgressRing } from '../components/charts/ProgressRing';

interface LifestyleViewProps {
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

export function LifestyleView({
  onNewHabit,
  onEditHabit,
  onRequestDelete,
}: LifestyleViewProps) {
  const {
    workspace,
    todayKey,
    toggleHabitCompletion,
    incrementHabitProgress,
    setHabitProgress,
    updateEntryNote,
    togglePauseHabit,
    loadAlgeriaPack,
  } = useHabits();

  const lifestyleHabits = useMemo(
    () =>
      workspace.habits
        .filter((h) => !h.archived && classifyHabitGroup(h, workspace.categories) === 'lifestyle')
        .sort((a, b) => a.order - b.order),
    [workspace.habits, workspace.categories]
  );

  const dueToday = useMemo(
    () => lifestyleHabits.filter((h) => isHabitScheduledOnDate(h, todayKey) || h.paused),
    [lifestyleHabits, todayKey]
  );

  const completedToday = useMemo(
    () => dueToday.filter((h) => isHabitCompletedOnDate(h, workspace.records, todayKey)).length,
    [dueToday, workspace.records, todayKey]
  );

  const rate = dueToday.length === 0 ? 0 : Math.round((completedToday / dueToday.length) * 100);
  const last9Dates = useMemo(() => getTrailingDates(todayKey, 9), [todayKey]);

  const weeklyLifeRate = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const dk of last9Dates) {
      for (const h of lifestyleHabits) {
        if (!isHabitScheduledOnDate(h, dk) || h.schedule.type === 'weekly') continue;
        total += 1;
        if (isHabitCompletedOnDate(h, workspace.records, dk)) done += 1;
      }
    }
    return total === 0 ? 0 : Math.round((done / total) * 100);
  }, [last9Dates, lifestyleHabits, workspace.records]);

  return (
    <div className="space-y-6">
      {/* Lifestyle summary header */}
      <section className="card-surface rounded-[26px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <ProgressRing
            percentage={rate}
            size={104}
            strokeWidth={10}
            color="var(--accent)"
            secondaryColor="var(--accent-hover)"
            sublabel={`${completedToday}/${dueToday.length}`}
            id="lifestyle-ring"
          />
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Sun className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>Everyday Life Tracker</span>
            </div>
            <h2 className="text-xl font-semibold text-ink">Daily balance & routines</h2>
            <p className="text-xs text-ink-muted tabular-nums">
              {weeklyLifeRate}% consistency over the last 9 days · prayers, hydration, rest, family & focus.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => loadAlgeriaPack('lifestyle')}
            className="px-3.5 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'color-mix(in srgb, var(--accent) 34%, transparent)',
              color: 'var(--accent)',
            }}
          >
            Load Everyday Life Pack
          </button>
          <button
            type="button"
            onClick={onNewHabit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl ui-control border ui-line text-xs font-medium text-ink transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Habit
          </button>
        </div>
      </section>

      {lifestyleHabits.length === 0 ? (
        <div className="card-surface rounded-[24px] p-10 text-center space-y-4">
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Add your everyday life routines — hydration, daily prayers, Quran reading, family time, outdoor walks, tidy desk, and good sleep before school.
          </p>
          <button
            type="button"
            onClick={() => loadAlgeriaPack('lifestyle')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
          >
            Load Everyday Life Habits
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lifestyleHabits.map((habit) => (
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
    </div>
  );
}
