import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import {
  formatMonthYear,
  getMonthCalendarGrid,
  getMonthDates,
  parseDateKey,
  shiftMonth,
  WEEKDAY_SHORT,
} from '../utils/dates';
import { getDailySummary, getPeriodCompletionRate } from '../utils/analytics';

interface CalendarViewProps {
  onSelectDate: (dateKey: string) => void;
}

export function CalendarView({ onSelectDate }: CalendarViewProps) {
  const { workspace, todayKey } = useHabits();
  const todayDt = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(todayDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDt.getMonth());

  const weekStartsOn = workspace.settings.weekStartsOn;
  const weekdayHeaders = useMemo(() => {
    const arr = [...WEEKDAY_SHORT];
    return weekStartsOn === 1 ? [...arr.slice(1), arr[0]] : arr;
  }, [weekStartsOn]);

  const activeHabits = useMemo(
    () => workspace.habits.filter((h) => !h.archived),
    [workspace.habits]
  );

  const grid = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth, weekStartsOn),
    [viewYear, viewMonth, weekStartsOn]
  );

  const monthStats = useMemo(() => {
    const dates = getMonthDates(viewYear, viewMonth);
    const period = getPeriodCompletionRate(activeHabits, workspace.records, dates, todayKey);
    let perfectDays = 0;
    for (const d of dates) {
      if (d > todayKey) continue;
      const s = getDailySummary(activeHabits, workspace.records, d);
      if (s.totalDue > 0 && s.percentage === 100) perfectDays += 1;
    }
    return { ...period, perfectDays };
  }, [viewYear, viewMonth, activeHabits, workspace.records, todayKey]);

  const handleShift = (delta: number) => {
    const next = shiftMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  const handleJumpToday = () => {
    const now = parseDateKey(todayKey);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="card-surface rounded-[24px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleShift(-1)}
            aria-label="Previous month"
            className="w-9 h-9 rounded-xl ui-control flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-lg sm:text-xl font-semibold text-ink min-w-[164px] text-center">
            {formatMonthYear(viewYear, viewMonth)}
          </h2>
          <button
            type="button"
            onClick={() => handleShift(1)}
            aria-label="Next month"
            className="w-9 h-9 rounded-xl ui-control flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleJumpToday}
            className="ml-1 px-3 py-1.5 rounded-xl ui-control text-xs font-medium transition-colors"
          >
            Today
          </button>
        </div>

        <div className="flex items-center gap-5 text-xs text-ink-muted tabular-nums">
          <div>
            <span className="font-mono text-ink font-semibold text-sm">{monthStats.rate}%</span>{' '}
            rate
          </div>
          <div>
            <span className="font-mono text-ink font-semibold text-sm">
              {monthStats.completed}/{monthStats.scheduled}
            </span>{' '}
            done
          </div>
          <div>
            <span
              className="font-mono font-semibold text-sm"
              style={{ color: 'var(--accent)' }}
            >
              {monthStats.perfectDays}
            </span>{' '}
            perfect
          </div>
        </div>
      </div>

      {/* Month grid */}
      <div className="card-surface rounded-[24px] p-3 sm:p-6">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2.5">
          {weekdayHeaders.map((day) => (
            <div
              key={day}
              className="text-center text-[11px] font-medium text-ink-dim py-1"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {grid.map(({ dateKey, inCurrentMonth }) => {
            const summary = getDailySummary(activeHabits, workspace.records, dateKey);
            const dayNum = Number(dateKey.slice(8, 10));
            const isToday = dateKey === todayKey;
            const isFuture = dateKey > todayKey;

            const completedColors = summary.completedHabitIds
              .slice(0, 5)
              .map((id) => activeHabits.find((h) => h.id === id)?.color ?? '#10B981');

            const cellBg =
              isFuture || summary.totalDue === 0
                ? 'var(--bg-control)'
                : summary.percentage === 100
                ? 'color-mix(in srgb, var(--accent) 18%, transparent)'
                : summary.percentage >= 60
                ? 'color-mix(in srgb, var(--accent) 10%, transparent)'
                : summary.percentage > 0
                ? 'color-mix(in srgb, var(--accent-secondary) 11%, transparent)'
                : 'var(--bg-control)';

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => onSelectDate(dateKey)}
                aria-label={`${dateKey}: ${summary.completed} of ${summary.totalDue} habits completed (${summary.percentage}%)`}
                className={`min-h-[68px] sm:min-h-[92px] p-2 sm:p-2.5 rounded-[14px] sm:rounded-[18px] flex flex-col justify-between text-left border transition-all duration-150 ${
                  inCurrentMonth ? 'opacity-100' : 'opacity-35'
                }`}
                style={{
                  backgroundColor: cellBg,
                  borderColor: isToday ? 'var(--accent)' : 'var(--border-subtle)',
                  boxShadow: isToday
                    ? '0 0 0 1px color-mix(in srgb, var(--accent) 32%, transparent)'
                    : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`font-mono text-xs sm:text-sm tabular-nums ${
                      isToday ? 'font-semibold' : 'font-medium text-ink'
                    }`}
                    style={isToday ? { color: 'var(--accent)' } : undefined}
                  >
                    {dayNum}
                  </span>
                  {!isFuture && summary.totalDue > 0 && (
                    <span className="hidden sm:inline font-mono text-[10px] text-ink-muted tabular-nums">
                      {summary.percentage}%
                    </span>
                  )}
                </div>

                {/* Progress indicators */}
                <div className="space-y-1.5 w-full">
                  {!isFuture && summary.totalDue > 0 && (
                    <div
                      className="h-1 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--ring-track)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${summary.percentage}%`,
                          backgroundColor:
                            summary.percentage === 100
                              ? 'var(--accent)'
                              : 'var(--accent-secondary)',
                        }}
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-1 flex-wrap min-h-[6px]">
                    {completedColors.map((col, i) => (
                      <span
                        key={i}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-ink-dim text-center">
          Select any day to inspect completion details or update historical records.
        </p>
      </div>
    </div>
  );
}
