import { useMemo, useState } from 'react';
import type { HeatmapCell } from '../../utils/analytics';
import { addDays, getWeekday, MONTH_SHORT, parseDateKey } from '../../utils/dates';

interface HabitHeatmapProps {
  cells: HeatmapCell[];
  view: 'month' | 'year';
  onViewChange?: (view: 'month' | 'year') => void;
  onSelectDate?: (dateKey: string) => void;
  compact?: boolean;
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'var(--heat-0)',
  1: 'var(--heat-1)',
  2: 'var(--heat-2)',
  3: 'var(--heat-3)',
  4: 'var(--heat-4)',
};

export function HabitHeatmap({
  cells,
  view,
  onViewChange,
  onSelectDate,
  compact = false,
}: HabitHeatmapProps) {
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

  const visibleCells = useMemo(() => {
    if (view === 'month') {
      return cells.slice(-35);
    }
    return cells.slice(-182);
  }, [cells, view]);

  const yearColumns = useMemo(() => {
    if (view !== 'year' || visibleCells.length === 0) return [];
    const cellMap = new Map(visibleCells.map((c) => [c.dateKey, c]));
    const first = visibleCells[0].dateKey;
    const last = visibleCells[visibleCells.length - 1].dateKey;
    const startPad = getWeekday(first);
    const startDate = addDays(first, -startPad);

    const cols: { key: string; monthLabel?: string; days: (HeatmapCell | null)[] }[] = [];
    let cursor = startDate;
    let lastMonth = -1;
    let safety = 0;

    while (cursor <= last && safety < 60) {
      safety += 1;
      const days: (HeatmapCell | null)[] = [];
      let monthLabel: string | undefined;

      for (let r = 0; r < 7; r++) {
        const dk = addDays(cursor, r);
        const dt = parseDateKey(dk);
        if (r === 0 && dt.getMonth() !== lastMonth && dk >= first) {
          monthLabel = MONTH_SHORT[dt.getMonth()];
          lastMonth = dt.getMonth();
        }
        days.push(cellMap.get(dk) ?? null);
      }

      cols.push({ key: cursor, monthLabel, days });
      cursor = addDays(cursor, 7);
    }

    return cols;
  }, [visibleCells, view]);

  const activePeriodStats = useMemo(() => {
    const withDue = visibleCells.filter((c) => c.total > 0);
    if (withDue.length === 0) return { avg: 0, perfectDays: 0 };
    const avg = Math.round(withDue.reduce((a, c) => a + c.rate, 0) / withDue.length);
    const perfectDays = withDue.filter((c) => c.rate === 100).length;
    return { avg, perfectDays };
  }, [visibleCells]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-ink-muted tabular-nums min-h-[18px]">
          {hovered ? (
            <span>
              <strong className="text-ink font-medium">{hovered.label}</strong>
              {' · '}
              {hovered.total > 0 ? (
                <>
                  {hovered.completed}/{hovered.total} completed ({hovered.rate}%)
                </>
              ) : (
                'No habits scheduled'
              )}
            </span>
          ) : (
            <span>
              Average <strong className="text-ink font-mono">{activePeriodStats.avg}%</strong>
              {' · '}
              <strong className="text-ink font-mono">{activePeriodStats.perfectDays}</strong> perfect{' '}
              {activePeriodStats.perfectDays === 1 ? 'day' : 'days'}
            </span>
          )}
        </div>

        {onViewChange && (
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg ui-control border ui-line">
            {(['month', 'year'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onViewChange(mode)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  view === mode ? 'ui-control-active' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {mode === 'month' ? '5 Weeks' : 'Half Year'}
              </button>
            ))}
          </div>
        )}
      </div>

      {view === 'month' ? (
        <div className={`grid grid-cols-7 ${compact ? 'gap-1.5' : 'gap-2'}`}>
          {visibleCells.map((cell) => (
            <button
              key={cell.dateKey}
              type="button"
              onMouseEnter={() => setHovered(cell)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(cell)}
              onBlur={() => setHovered(null)}
              onClick={() => onSelectDate?.(cell.dateKey)}
              aria-label={`${cell.label}: ${cell.completed} of ${cell.total} completed (${cell.rate}%)`}
              style={{
                backgroundColor: LEVEL_COLORS[cell.level],
                boxShadow: cell.isToday ? '0 0 0 2px var(--accent)' : undefined,
              }}
              className="aspect-square w-full rounded-[7px] transition-transform duration-150 hover:scale-105"
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <div className="inline-flex gap-[5px] min-w-max">
            {yearColumns.map((col) => (
              <div key={col.key} className="flex flex-col gap-[5px]">
                <span className="h-3.5 text-[10px] text-ink-dim font-medium whitespace-nowrap">
                  {col.monthLabel ?? ''}
                </span>
                {col.days.map((cell, rIdx) => {
                  if (!cell) {
                    return <span key={`${col.key}-${rIdx}`} className="w-3.5 h-3.5 rounded-[4px]" />;
                  }
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onMouseEnter={() => setHovered(cell)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(cell)}
                      onBlur={() => setHovered(null)}
                      onClick={() => onSelectDate?.(cell.dateKey)}
                      aria-label={`${cell.label}: ${cell.completed} of ${cell.total} completed (${cell.rate}%)`}
                      style={{
                        backgroundColor: LEVEL_COLORS[cell.level],
                        boxShadow: cell.isToday ? '0 0 0 1.5px var(--accent)' : undefined,
                      }}
                      className="w-3.5 h-3.5 rounded-[4px] transition-transform duration-150 hover:scale-125"
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Intensity legend */}
      <div className="flex items-center justify-end gap-1.5 text-[11px] text-ink-dim">
        <span>Less</span>
        {([0, 1, 2, 3, 4] as const).map((lvl) => (
          <span
            key={lvl}
            style={{ backgroundColor: LEVEL_COLORS[lvl] }}
            className="w-2.5 h-2.5 rounded-[3px]"
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
