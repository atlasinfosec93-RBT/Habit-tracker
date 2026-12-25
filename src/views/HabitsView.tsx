import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Flame,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import type { Habit } from '../types/habit';
import { getHabitIcon } from '../utils/icons';
import {
  calculateBestStreak,
  calculateCurrentStreak,
  formatScheduleLabel,
} from '../utils/streaks';
import { getHabitConsistencyStats } from '../utils/analytics';

type StatusTab = 'active' | 'paused' | 'archived';

interface HabitsViewProps {
  onNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDelete: (habit: Habit) => void;
}

export function HabitsView({ onNewHabit, onEditHabit, onRequestDelete }: HabitsViewProps) {
  const {
    workspace,
    todayKey,
    toggleArchiveHabit,
    togglePauseHabit,
    reorderHabits,
  } = useHabits();

  const [statusTab, setStatusTab] = useState<StatusTab>('active');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const statsMap = useMemo(() => {
    const arr = getHabitConsistencyStats(
      workspace.habits,
      workspace.records,
      todayKey,
      30,
      workspace.settings.weekStartsOn
    );
    return new Map(arr.map((s) => [s.habit.id, s]));
  }, [workspace.habits, workspace.records, todayKey, workspace.settings.weekStartsOn]);

  const sortedAll = useMemo(
    () => [...workspace.habits].sort((a, b) => a.order - b.order),
    [workspace.habits]
  );

  const visibleHabits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedAll.filter((h) => {
      if (statusTab === 'archived' && !h.archived) return false;
      if (statusTab === 'paused' && (h.archived || !h.paused)) return false;
      if (statusTab === 'active' && (h.archived || h.paused)) return false;
      if (categoryFilter !== 'all' && h.categoryId !== categoryFilter) return false;
      if (q && !h.name.toLowerCase().includes(q) && !(h.notes ?? '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sortedAll, statusTab, categoryFilter, search]);

  const counts = useMemo(
    () => ({
      active: sortedAll.filter((h) => !h.archived && !h.paused).length,
      paused: sortedAll.filter((h) => !h.archived && h.paused).length,
      archived: sortedAll.filter((h) => h.archived).length,
    }),
    [sortedAll]
  );

  const moveHabit = (habitId: string, direction: -1 | 1) => {
    const currentOrder = sortedAll.map((h) => h.id);
    const idx = currentOrder.indexOf(habitId);
    if (idx === -1) return;
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= currentOrder.length) return;
    const next = [...currentOrder];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    reorderHabits(next);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl border ui-line self-start"
          style={{ backgroundColor: 'var(--bg-control)' }}
        >
          {(
            [
              { id: 'active', label: `Active (${counts.active})` },
              { id: 'paused', label: `Paused (${counts.paused})` },
              { id: 'archived', label: `Archived (${counts.archived})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                statusTab === tab.id ? 'ui-control-active' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-ink-dim absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search habits..."
              aria-label="Search habits"
              className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl ui-input text-sm"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-xl ui-input text-sm"
          >
            <option value="all">All categories</option>
            {workspace.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      {visibleHabits.length === 0 ? (
        <div className="card-surface rounded-[24px] p-12 text-center space-y-4">
          <p className="text-sm text-ink-muted">
            {workspace.habits.length === 0
              ? 'No habits created yet. Add your first habit to start tracking.'
              : `No ${statusTab} habits match your current filters.`}
          </p>
          {workspace.habits.length === 0 && (
            <button
              type="button"
              onClick={onNewHabit}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Create Habit
            </button>
          )}
        </div>
      ) : (
        <div className="card-surface rounded-[24px] ui-divider overflow-hidden">
          {visibleHabits.map((habit, idx) => {
            const Icon = getHabitIcon(habit.icon);
            const cat = workspace.categories.find((c) => c.id === habit.categoryId);
            const stat = statsMap.get(habit.id);
            const streak = calculateCurrentStreak(
              habit,
              workspace.records,
              todayKey,
              workspace.settings.weekStartsOn
            );
            const best = calculateBestStreak(
              habit,
              workspace.records,
              todayKey,
              workspace.settings.weekStartsOn
            );

            return (
              <div
                key={habit.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition-colors"
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-row-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${habit.color}20`, color: habit.color }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink truncate">{habit.name}</span>
                      {habit.paused && (
                        <span className="text-[11px] font-medium" style={{ color: 'var(--warning)' }}>
                          Paused
                        </span>
                      )}
                      {habit.archived && (
                        <span className="text-[11px] font-medium text-ink-dim">Archived</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                      {cat && <span>{cat.name}</span>}
                      <span aria-hidden="true" className="text-ink-dim">·</span>
                      <span>{formatScheduleLabel(habit)}</span>
                      {habit.type !== 'boolean' && (
                        <>
                          <span aria-hidden="true" className="text-ink-dim">·</span>
                          <span className="font-mono tabular-nums">
                            Target {habit.target} {habit.unit ?? ''}
                          </span>
                        </>
                      )}
                      {habit.notes && (
                        <>
                          <span aria-hidden="true" className="text-ink-dim hidden md:inline">·</span>
                          <span className="hidden md:inline truncate max-w-[260px] text-ink-dim">
                            {habit.notes}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Metrics & actions */}
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                    <div className="text-right">
                      <div className="text-ink font-medium">{stat ? `${stat.rate}%` : '—'}</div>
                      <div className="text-[10px] text-ink-dim font-sans">30d rate</div>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 text-ink">
                        <Flame className="w-3 h-3" style={{ color: 'var(--warning)' }} />
                        {streak}
                      </div>
                      <div className="text-[10px] text-ink-dim font-sans">best {best}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5">
                    {statusTab === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => moveHabit(habit.id, -1)}
                          disabled={idx === 0}
                          aria-label={`Move "${habit.name}" up`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover disabled:opacity-25"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveHabit(habit.id, 1)}
                          disabled={idx === visibleHabits.length - 1}
                          aria-label={`Move "${habit.name}" down`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover disabled:opacity-25"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    {!habit.archived && (
                      <button
                        type="button"
                        onClick={() => togglePauseHabit(habit.id)}
                        aria-label={habit.paused ? `Resume "${habit.name}"` : `Pause "${habit.name}"`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover"
                      >
                        {habit.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleArchiveHabit(habit.id)}
                      aria-label={habit.archived ? `Restore "${habit.name}"` : `Archive "${habit.name}"`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover"
                    >
                      {habit.archived ? (
                        <ArchiveRestore className="w-3.5 h-3.5" />
                      ) : (
                        <Archive className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditHabit(habit)}
                      aria-label={`Edit "${habit.name}"`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRequestDelete(habit)}
                      aria-label={`Delete "${habit.name}"`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:bg-surface-hover transition-colors"
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--danger)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '';
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
