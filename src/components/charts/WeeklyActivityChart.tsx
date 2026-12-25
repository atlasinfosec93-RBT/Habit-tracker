import { useState } from 'react';
import { motion } from 'framer-motion';
import type { WeeklyComparisonDay } from '../../utils/analytics';

interface WeeklyActivityChartProps {
  days: WeeklyComparisonDay[];
  currentWeekRate: number;
  previousWeekRate: number;
  delta: number;
}

export function WeeklyActivityChart({
  days,
  currentWeekRate,
  previousWeekRate,
  delta,
}: WeeklyActivityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeDay = hoveredIdx !== null ? days[hoveredIdx] : null;

  return (
    <div className="flex flex-col h-full">
      {/* Header summary row */}
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
            {currentWeekRate}%
          </span>
          <span
            className="text-xs font-medium tabular-nums"
            style={{
              color:
                delta > 0
                  ? 'var(--positive)'
                  : delta < 0
                  ? 'var(--warning)'
                  : 'var(--ink-muted)',
            }}
          >
            {delta > 0 ? `+${delta}%` : delta < 0 ? `${delta}%` : 'Even'} vs. last week ({previousWeekRate}%)
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[4px]" style={{ backgroundColor: 'var(--accent)' }} />
            This week
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[4px]" style={{ backgroundColor: 'var(--bar-prev)' }} />
            Last week
          </span>
        </div>
      </div>

      {/* Bars container */}
      <div className="relative flex-1 min-h-[190px] flex flex-col justify-end">
        {/* Horizontal subtle guide lines */}
        <div className="absolute inset-x-0 top-2 bottom-9 flex flex-col justify-between pointer-events-none">
          {[100, 50, 0].map((mark) => (
            <div key={mark} className="flex items-center gap-2">
              <span className="w-8 font-mono text-[10px] text-ink-dim tabular-nums text-right">
                {mark}%
              </span>
              <div className="flex-1 border-b border-dashed" style={{ borderColor: 'var(--chart-grid)' }} />
            </div>
          ))}
        </div>

        {/* Tooltip floating readout */}
        {activeDay && (
          <div
            style={{ backgroundColor: 'var(--bg-tooltip)', borderColor: 'var(--border-strong)' }}
            className="absolute -top-3 right-0 z-10 px-3 py-1.5 rounded-xl border shadow-lg pointer-events-none text-xs"
          >
            <div className="flex items-center gap-2 text-ink font-medium">
              <span>{activeDay.label}, {activeDay.shortDate}</span>
              {activeDay.isToday && <span style={{ color: 'var(--accent)' }}>· Today</span>}
            </div>
            <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] tabular-nums text-ink-muted">
              <span>
                Now:{' '}
                <strong className="text-ink">
                  {activeDay.isFuture ? '—' : `${activeDay.currentRate}%`}
                </strong>{' '}
                {!activeDay.isFuture && `(${activeDay.completed}/${activeDay.total})`}
              </span>
              <span>
                Prev: <strong className="text-ink-muted">{activeDay.previousRate}%</strong>
              </span>
            </div>
          </div>
        )}

        <div className="relative pl-10 pr-1 grid grid-cols-7 gap-2 sm:gap-4 items-end h-[156px]">
          {days.map((day, idx) => {
            const isHovered = hoveredIdx === idx;
            const prevH = Math.max(day.previousRate > 0 ? 6 : 2, day.previousRate);
            const currH = day.isFuture ? 0 : Math.max(day.currentRate > 0 ? 6 : 2, day.currentRate);

            return (
              <button
                key={day.dateKey}
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                aria-label={`${day.label} ${day.shortDate}: ${day.isFuture ? 'upcoming' : `${day.currentRate}% complete, previous week ${day.previousRate}%`}`}
                className="group flex flex-col items-center justify-end h-full focus:outline-none rounded-xl"
              >
                <div className="relative w-full max-w-[44px] h-[142px] flex items-end justify-center gap-1.5">
                  {/* Previous week bar */}
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.45, delay: idx * 0.035, ease: [0.16, 1, 0.3, 1] }}
                    style={{
                      height: `${prevH}%`,
                      transformOrigin: 'bottom',
                      backgroundColor: isHovered ? 'var(--bar-prev-hover)' : 'var(--bar-prev)',
                    }}
                    className="w-2.5 sm:w-3 rounded-full transition-colors"
                  />

                  {/* Current week bar */}
                  {day.isFuture ? (
                    <div
                      style={{ borderColor: 'var(--border-strong)' }}
                      className="w-3.5 sm:w-4 h-[6%] rounded-full border border-dashed"
                    />
                  ) : (
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.55, delay: idx * 0.045, ease: [0.16, 1, 0.3, 1] }}
                      style={{
                        height: `${currH}%`,
                        transformOrigin: 'bottom',
                        background:
                          day.currentRate === 0
                            ? 'var(--ring-track)'
                            : day.isToday
                            ? 'linear-gradient(180deg, var(--bar-today-top) 0%, var(--bar-today-bot) 100%)'
                            : 'linear-gradient(180deg, var(--bar-day-top) 0%, var(--bar-day-bot) 100%)',
                        boxShadow:
                          day.isToday && day.currentRate > 0
                            ? '0 0 18px -4px var(--accent-glow)'
                            : 'none',
                      }}
                      className={`w-3.5 sm:w-4 rounded-full transition-opacity ${
                        hoveredIdx !== null && !isHovered ? 'opacity-65' : 'opacity-100'
                      }`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Day labels */}
        <div className="pl-10 pr-1 grid grid-cols-7 gap-2 sm:gap-4 mt-2.5">
          {days.map((day, idx) => (
            <div key={day.dateKey} className="text-center">
              <span
                style={day.isToday ? { color: 'var(--accent)' } : undefined}
                className={`text-xs font-medium ${
                  day.isToday
                    ? ''
                    : hoveredIdx === idx
                    ? 'text-ink'
                    : 'text-ink-muted'
                }`}
              >
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
