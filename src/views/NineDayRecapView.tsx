import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Save,
} from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { addDays, formatShortDate } from '../utils/dates';
import { getNineDayRecap } from '../utils/recap';
import { getHabitIcon } from '../utils/icons';
import { isHabitCompletedOnDate, isHabitScheduledOnDate } from '../utils/streaks';
import { ProgressRing } from '../components/charts/ProgressRing';
import { AnimatedNumber } from '../components/charts/AnimatedNumber';

function getContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#09090B' : '#FFFFFF';
}

export function NineDayRecapView() {
  const {
    workspace,
    todayKey,
    toggleHabitCompletion,
    saveRecapNote,
    loadAlgeriaPack,
  } = useHabits();

  const [windowEnd, setWindowEnd] = useState(todayKey);
  const recap = useMemo(
    () =>
      getNineDayRecap(
        workspace.habits,
        workspace.categories,
        workspace.records,
        workspace.schedule ?? [],
        windowEnd,
        todayKey
      ),
    [workspace.habits, workspace.categories, workspace.records, workspace.schedule, windowEnd, todayKey]
  );

  const savedNote = workspace.recapNotes?.[windowEnd];
  const [wins, setWins] = useState(savedNote?.wins ?? '');
  const [toReview, setToReview] = useState(savedNote?.toReview ?? '');
  const [nextFocus, setNextFocus] = useState(savedNote?.nextFocus ?? '');

  useEffect(() => {
    setWins(savedNote?.wins ?? '');
    setToReview(savedNote?.toReview ?? '');
    setNextFocus(savedNote?.nextFocus ?? '');
  }, [windowEnd, savedNote?.wins, savedNote?.toReview, savedNote?.nextFocus]);

  const hasUnsavedNote =
    wins !== (savedNote?.wins ?? '') ||
    toReview !== (savedNote?.toReview ?? '') ||
    nextFocus !== (savedNote?.nextFocus ?? '');

  const formatHoursMins = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  };

  const hasAnyHabits = workspace.habits.filter((h) => !h.archived).length > 0;

  return (
    <div className="space-y-6">
      {/* Window navigator */}
      <section className="card-surface rounded-[24px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setWindowEnd((d) => addDays(d, -9))}
            aria-label="Previous 9-day recap"
            className="w-9 h-9 rounded-xl ui-control flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-ink tabular-nums">
              {formatShortDate(recap.windowStart)} – {formatShortDate(recap.windowEnd)}
            </h2>
            <p className="text-xs text-ink-muted">9-Day Study & Lifestyle Sprint</p>
          </div>
          <button
            type="button"
            onClick={() => setWindowEnd((d) => addDays(d, 9))}
            disabled={windowEnd >= todayKey}
            aria-label="Next 9-day recap"
            className="w-9 h-9 rounded-xl ui-control disabled:opacity-30 flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {windowEnd !== todayKey && (
            <button
              type="button"
              onClick={() => setWindowEnd(todayKey)}
              className="px-3 py-1.5 rounded-xl ui-control text-xs font-medium"
            >
              Latest
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => loadAlgeriaPack('both')}
          className="px-3.5 py-2 rounded-xl ui-control border ui-line text-xs font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Load Study & Life Pack
        </button>
      </section>

      {!hasAnyHabits ? (
        <div className="card-surface rounded-[24px] p-10 text-center space-y-4">
          <h3 className="text-lg font-semibold text-ink">Start your first 9-day recap cycle</h3>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            Load the modifiable Algerian Study & Lifestyle pack (synced with your Dimanche → Jeudi timetable) or add your own habits to track 9-day sprints.
          </p>
          <button
            type="button"
            onClick={() => loadAlgeriaPack('both')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
          >
            Load Study & Lifestyle Pack
          </button>
        </div>
      ) : (
        <>
          {/* Hero 9-day stats */}
          <section className="card-surface rounded-[26px] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center gap-8">
            <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
              <ProgressRing
                percentage={recap.overallRate}
                size={136}
                strokeWidth={13}
                color="var(--accent-secondary)"
                secondaryColor="var(--accent)"
                sublabel="9-day rate"
                id="recap-ring"
              />
              <div className="text-center sm:text-left space-y-1.5">
                <div className="text-xs text-ink-muted">Overall 9-day consistency</div>
                <h3 className="text-2xl font-semibold text-ink tracking-tight">
                  {recap.overallRate >= 80
                    ? 'Strong 9-day cycle'
                    : recap.overallRate >= 50
                    ? 'Steady momentum'
                    : 'Room to rebuild focus'}
                </h3>
                <p className="text-xs text-ink-muted tabular-nums">
                  {recap.delta > 0
                    ? `+${recap.delta}% vs previous 9 days (${recap.prevOverallRate}%)`
                    : recap.delta < 0
                    ? `${recap.delta}% vs previous 9 days (${recap.prevOverallRate}%)`
                    : recap.prevOverallRate > 0
                    ? `Matching previous 9 days (${recap.prevOverallRate}%)`
                    : 'First 9-day window tracked'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 lg:pl-8 lg:border-l ui-line shrink-0">
              <div>
                <div className="text-xs text-ink-muted flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" style={{ color: 'var(--info)' }} />
                  Study time
                </div>
                <div className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                  {formatHoursMins(recap.totalStudyMinutes)}
                </div>
                <div className="text-[11px] text-ink-dim">logged</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Study rate</div>
                <div
                  className="mt-1 font-mono text-xl font-semibold tabular-nums"
                  style={{ color: 'var(--info)' }}
                >
                  <AnimatedNumber value={recap.studyRate} suffix="%" />
                </div>
                <div className="text-[11px] text-ink-dim tabular-nums">
                  {recap.studyCompleted}/{recap.studyScheduled}
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Lifestyle</div>
                <div
                  className="mt-1 font-mono text-xl font-semibold tabular-nums"
                  style={{ color: 'var(--accent)' }}
                >
                  <AnimatedNumber value={recap.lifestyleRate} suffix="%" />
                </div>
                <div className="text-[11px] text-ink-dim tabular-nums">
                  {recap.lifestyleCompleted}/{recap.lifestyleScheduled}
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Active days</div>
                <div className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                  {recap.studyDaysActive}/9
                </div>
                <div className="text-[11px] text-ink-dim">studied</div>
              </div>
            </div>
          </section>

          {/* 9-Day Mini Bar Summary Strip (snap-scroll on mobile, full 9-col grid on desktop) */}
          <section className="card-surface rounded-[24px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-ink">Day-by-Day 9-Day Pulse</h3>
              <span className="sm:hidden text-[11px] text-ink-dim">Swipe days →</span>
            </div>
            <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-1 px-1 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-9 gap-2.5">
              {recap.days.map((d) => (
                <div
                  key={d.dateKey}
                  className="snap-center shrink-0 w-[78px] sm:w-auto p-3 rounded-[16px] border flex flex-col items-center gap-2"
                  style={
                    d.isToday
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'color-mix(in srgb, var(--accent) 42%, transparent)',
                        }
                      : {
                          backgroundColor: 'var(--bg-control)',
                          borderColor: 'var(--border-subtle)',
                        }
                  }
                >
                  <div className="text-center">
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: d.isToday ? 'var(--accent)' : 'var(--ink-muted)' }}
                    >
                      {d.weekdayShort}
                    </div>
                    <div className="font-mono text-[10px] text-ink-dim tabular-nums">{d.shortDate}</div>
                  </div>
                  <div className="w-full h-14 flex items-end justify-center gap-1">
                    <div
                      className="w-2.5 rounded-full"
                      style={{
                        backgroundColor: 'var(--accent-secondary)',
                        height: `${d.isFuture ? 4 : Math.max(8, d.studyTotal > 0 ? Math.round((d.studyCompleted / d.studyTotal) * 100) : 6)}%`,
                        opacity: d.isFuture ? 0.2 : 0.9,
                      }}
                      title={`Study: ${d.studyCompleted}/${d.studyTotal}`}
                    />
                    <div
                      className="w-2.5 rounded-full"
                      style={{
                        backgroundColor: 'var(--accent)',
                        height: `${d.isFuture ? 4 : Math.max(8, d.lifestyleTotal > 0 ? Math.round((d.lifestyleCompleted / d.lifestyleTotal) * 100) : 6)}%`,
                        opacity: d.isFuture ? 0.2 : 0.9,
                      }}
                      title={`Lifestyle: ${d.lifestyleCompleted}/${d.lifestyleTotal}`}
                    />
                  </div>
                  <div className="font-mono text-[11px] text-ink tabular-nums">
                    {d.isFuture ? '—' : `${d.overallRate}%`}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-end gap-4 text-[11px] text-ink-dim">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent-secondary)' }} />
                Study
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                Lifestyle
              </span>
            </div>
          </section>

          {/* Strongest vs Needs Review callouts */}
          {(recap.strongestHabit || recap.needsReviewHabit) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recap.strongestHabit && (
                <div className="card-surface rounded-[22px] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      <Award className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-ink-muted">Strongest Study Subject (9d)</div>
                      <div className="text-sm font-semibold text-ink truncate">
                        {recap.strongestHabit.habit.name}
                      </div>
                    </div>
                  </div>
                  <span
                    className="font-mono text-lg font-semibold tabular-nums shrink-0"
                    style={{ color: 'var(--accent)' }}
                  >
                    {recap.strongestHabit.rate}%
                  </span>
                </div>
              )}

              {recap.needsReviewHabit && (
                <div className="card-surface rounded-[22px] p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--warning) 14%, transparent)',
                        color: 'var(--warning)',
                      }}
                    >
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-ink-muted">Prioritize Next 9 Days</div>
                      <div className="text-sm font-semibold text-ink truncate">
                        {recap.needsReviewHabit.habit.name}
                      </div>
                    </div>
                  </div>
                  <span
                    className="font-mono text-lg font-semibold tabular-nums shrink-0"
                    style={{ color: 'var(--warning)' }}
                  >
                    {recap.needsReviewHabit.rate}%
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Interactive 9-Day Check Matrix */}
          <section className="card-surface rounded-[24px] p-5 sm:p-6 overflow-x-auto">
            <div className="flex items-center justify-between mb-4 gap-2">
              <h3 className="text-base font-semibold text-ink">Interactive 9-Day Tracker Matrix</h3>
              <span className="text-xs text-ink-dim hidden sm:inline">Click any square to mark or correct</span>
            </div>

            <div className="overflow-x-auto no-scrollbar -mx-2 px-2">
              <div className="min-w-[640px] space-y-5">
                {[
                  { title: 'Study Habits', rows: recap.studyHabits },
                  { title: 'Lifestyle & Everyday Life', rows: recap.lifestyleHabits },
                ].map((group) =>
                  group.rows.length === 0 ? null : (
                    <div key={group.title} className="space-y-2">
                      <div className="text-xs font-medium text-ink-muted px-1">{group.title}</div>
                      <div className="space-y-1.5">
                        {group.rows.map((row) => {
                          const Icon = getHabitIcon(row.habit.icon);
                          return (
                            <div
                              key={row.habit.id}
                              className="grid grid-cols-[minmax(150px,1.4fr)_repeat(9,minmax(38px,1fr))_52px] items-center gap-1.5 py-1.5 px-1 rounded-xl transition-colors"
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = 'var(--bg-row-hover)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              <div
                                className="sticky left-0 z-10 flex items-center gap-2 min-w-0 pr-2.5 py-1 rounded-l-lg border-r ui-line"
                                style={{ backgroundColor: 'var(--bg-panel)' }}
                              >
                                <Icon
                                  className="w-4 h-4 shrink-0"
                                  style={{ color: row.habit.color }}
                                />
                                <span className="text-xs sm:text-[13px] font-medium text-ink truncate">
                                  {row.habit.name}
                                </span>
                              </div>

                            {recap.dates.map((dk) => {
                              const scheduled = isHabitScheduledOnDate(row.habit, dk);
                              const done = isHabitCompletedOnDate(row.habit, workspace.records, dk);
                              const isFuture = dk > todayKey;
                              return (
                                <button
                                  key={dk}
                                  type="button"
                                  disabled={isFuture}
                                  onClick={() => toggleHabitCompletion(row.habit.id, dk)}
                                  aria-label={`${row.habit.name} on ${dk}: ${done ? 'completed' : scheduled ? 'not completed' : 'optional'}`}
                                  className="h-8 w-full rounded-lg flex items-center justify-center transition-colors disabled:opacity-25 border"
                                  style={
                                    done
                                      ? {
                                          backgroundColor: row.habit.color,
                                          borderColor: 'transparent',
                                          color: getContrastInk(row.habit.color),
                                        }
                                      : scheduled
                                      ? {
                                          backgroundColor: 'var(--bg-control)',
                                          borderColor: 'var(--border-subtle)',
                                        }
                                      : {
                                          backgroundColor: 'transparent',
                                          borderStyle: 'dashed',
                                          borderColor: 'var(--border-subtle)',
                                        }
                                  }
                                >
                                  {done && <Check className="w-3.5 h-3.5" strokeWidth={2.8} />}
                                </button>
                              );
                            })}

                            <span className="font-mono text-xs text-ink-muted text-right tabular-nums">
                              {row.rate}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  )
                )}
              </div>
            </div>
          </section>

          {/* 9-Day Study Reflection Notes */}
          <section className="card-surface rounded-[24px] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-ink">9-Day Study Reflection</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Saved privately in your browser for {formatShortDate(recap.windowStart)} – {formatShortDate(recap.windowEnd)}.
                </p>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-auto">
                <span className="text-[11px] font-medium" style={{ color: hasUnsavedNote ? 'var(--warning)' : 'var(--ink-dim)' }}>
                  {hasUnsavedNote ? 'Unsaved changes' : savedNote ? 'Saved' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => saveRecapNote(windowEnd, { wins, toReview, nextFocus })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Reflection
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="recap-wins" className="block text-xs font-medium text-ink-muted">
                  What went well
                </label>
                <textarea
                  id="recap-wins"
                  rows={3}
                  value={wins}
                  onChange={(e) => setWins(e.target.value)}
                  placeholder="Lessons mastered, streaks kept, steady energy..."
                  className="w-full px-3.5 py-2.5 rounded-xl ui-input text-sm resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="recap-review" className="block text-xs font-medium text-ink-muted">
                  Topics to review again
                </label>
                <textarea
                  id="recap-review"
                  rows={3}
                  value={toReview}
                  onChange={(e) => setToReview(e.target.value)}
                  placeholder="Hard philosophy essays, math exercises, vocab lists..."
                  className="w-full px-3.5 py-2.5 rounded-xl ui-input text-sm resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="recap-next" className="block text-xs font-medium text-ink-muted">
                  Focus for next 9 days
                </label>
                <textarea
                  id="recap-next"
                  rows={3}
                  value={nextFocus}
                  onChange={(e) => setNextFocus(e.target.value)}
                  placeholder="One realistic priority for the upcoming 9-day sprint..."
                  className="w-full px-3.5 py-2.5 rounded-xl ui-input text-sm resize-none"
                />
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
