import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Minus, Plus, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { getDailySummary } from '../utils/analytics';
import { formatReadableDate } from '../utils/dates';
import { getHabitIcon } from '../utils/icons';
import { getEntry, isHabitCompletedOnDate, isHabitPausedOnDate, isHabitScheduledOnDate } from '../utils/streaks';
import { ProgressRing } from './charts/ProgressRing';

function getContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#09090B' : '#FFFFFF';
}

interface DayDetailDrawerProps {
  dateKey: string | null;
  onClose: () => void;
}

export function DayDetailDrawer({ dateKey, onClose }: DayDetailDrawerProps) {
  const {
    workspace,
    todayKey,
    toggleHabitCompletion,
    incrementHabitProgress,
  } = useHabits();

  useEffect(() => {
    if (!dateKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dateKey, onClose]);

  const summary = dateKey
    ? getDailySummary(workspace.habits, workspace.records, dateKey)
    : null;

  const isFuture = dateKey ? dateKey > todayKey : false;

  const activeHabits = workspace.habits
    .filter((h) => !h.archived)
    .sort((a, b) => a.order - b.order);

  const dayHabits = dateKey
    ? activeHabits.filter((h) => {
        if (dateKey < h.createdAt) return false;
        return isHabitScheduledOnDate(h, dateKey) || Boolean(getEntry(workspace.records, h.id, dateKey));
      })
    : [];

  return (
    <AnimatePresence>
      {dateKey && summary && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Activity history for ${formatReadableDate(dateKey)}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 backdrop-blur-sm"
            style={{ backgroundColor: 'var(--bg-backdrop)' }}
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md h-full ui-panel border-l ui-line flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b ui-line">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  {formatReadableDate(dateKey)}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {dateKey === todayKey
                    ? 'Today’s activity'
                    : isFuture
                    ? 'Upcoming scheduled habits'
                    : 'Click any habit to correct its record'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close day detail"
                className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Summary ring */}
              <div className="flex items-center gap-5 p-5 rounded-[22px] card-surface">
                <ProgressRing
                  percentage={summary.percentage}
                  size={96}
                  strokeWidth={10}
                  id="drawer-ring"
                  color="var(--accent)"
                  secondaryColor="var(--accent-hover)"
                  sublabel={`${summary.completed}/${summary.totalDue}`}
                />
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-ink">
                    {summary.totalDue === 0
                      ? 'Rest day'
                      : summary.percentage === 100
                      ? 'Perfect day'
                      : `${summary.percentage}% completed`}
                  </div>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {summary.completed} completed · {summary.missedHabitIds.length} missed
                    {summary.bonusCompleted > 0 ? ` · ${summary.bonusCompleted} weekly goal` : ''}
                  </p>
                </div>
              </div>

              {/* Habits list */}
              <div className="space-y-2.5">
                {dayHabits.length === 0 ? (
                  <p className="text-sm text-ink-dim text-center py-8">
                    No habits were tracked on this date.
                  </p>
                ) : (
                  dayHabits.map((h) => {
                    const Icon = getHabitIcon(h.icon);
                    const entry = getEntry(workspace.records, h.id, dateKey);
                    const done = isHabitCompletedOnDate(h, workspace.records, dateKey);
                    const paused = isHabitPausedOnDate(h, dateKey);
                    const cat = workspace.categories.find((c) => c.id === h.categoryId);
                    const step = h.type === 'duration' ? (h.target >= 45 ? 15 : 5) : 1;

                    return (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-[18px] border ui-line"
                        style={{ backgroundColor: 'var(--bg-control)' }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${h.color}20`, color: h.color }}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-ink truncate">{h.name}</div>
                            <div className="text-xs text-ink-dim tabular-nums">
                              {cat?.name ?? 'Habit'}
                              {h.type !== 'boolean' && ` · ${entry?.value ?? 0}/${h.target} ${h.unit ?? ''}`}
                              {paused && ' · Paused'}
                              {entry?.note && ` · "${entry.note}"`}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {h.type !== 'boolean' && !isFuture && (
                            <>
                              <button
                                type="button"
                                onClick={() => incrementHabitProgress(h.id, dateKey, -step)}
                                aria-label={`Decrease ${h.name}`}
                                className="w-7 h-7 rounded-lg flex items-center justify-center ui-control"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => incrementHabitProgress(h.id, dateKey, step)}
                                aria-label={`Increase ${h.name}`}
                                className="w-7 h-7 rounded-lg flex items-center justify-center ui-control"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={isFuture}
                            onClick={() => toggleHabitCompletion(h.id, dateKey)}
                            aria-label={done ? `Mark ${h.name} incomplete` : `Mark ${h.name} complete`}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-35 ${
                              done ? '' : 'ui-control'
                            }`}
                            style={
                              done
                                ? { backgroundColor: h.color, color: getContrastInk(h.color) }
                                : undefined
                            }
                          >
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
