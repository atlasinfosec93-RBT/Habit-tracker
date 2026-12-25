import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { CategoryBreakdownItem } from '../../utils/analytics';

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  size?: number;
}

export function CategoryDonutChart({ items, size = 188 }: CategoryDonutChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  const totalCompleted = items.reduce((a, i) => a + i.completed, 0);

  const segments = useMemo(() => {
    const valid = items.filter((i) => i.completed > 0);
    if (valid.length === 0 || totalCompleted === 0) return [];
    // Round caps extend by strokeWidth / 2 on each end, so reserve cap + visible gap
    const capAndGap = valid.length > 1 ? strokeWidth + 9 : 0;
    let cursor = 0;
    return valid.map((item) => {
      const fraction = item.completed / totalCompleted;
      const rawLen = fraction * circumference;
      const visibleLen = Math.max(2, rawLen - capAndGap);
      const startOffset = cursor + capAndGap / 2;
      cursor += rawLen;
      return {
        item,
        dashArray: `${visibleLen} ${Math.max(0, circumference - visibleLen)}`,
        dashOffset: -startOffset,
      };
    });
  }, [items, totalCompleted, circumference]);

  const focused = items.find((i) => i.categoryId === activeId) ?? null;

  if (items.length === 0 || totalCompleted === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center text-sm text-ink-dim">
        Complete habits to reveal category distribution
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div
        className="relative shrink-0"
        style={{ width: size, height: size }}
        onMouseLeave={() => setActiveId(null)}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg, idx) => {
            const dimmed = activeId !== null && activeId !== seg.item.categoryId;
            return (
              <motion.circle
                key={seg.item.categoryId}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.item.color}
                strokeWidth={activeId === seg.item.categoryId ? strokeWidth + 3 : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                initial={{ opacity: 0 }}
                animate={{ opacity: dimmed ? 0.28 : 1 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                onMouseEnter={() => setActiveId(seg.item.categoryId)}
                className="cursor-pointer transition-[stroke-width] duration-200"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          {focused ? (
            <>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {focused.sharePercent}%
              </span>
              <span className="text-[11px] font-medium text-ink-muted truncate max-w-[92px]">
                {focused.name}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                {totalCompleted}
              </span>
              <span className="text-[11px] text-ink-muted">Completions</span>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {items.map((item) => {
          const isActive = activeId === item.categoryId;
          return (
            <button
              key={item.categoryId}
              type="button"
              onMouseEnter={() => setActiveId(item.categoryId)}
              onMouseLeave={() => setActiveId(null)}
              onFocus={() => setActiveId(item.categoryId)}
              onBlur={() => setActiveId(null)}
              style={{
                backgroundColor: isActive ? 'var(--bg-control-hover)' : 'transparent',
              }}
              className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-ink truncate">{item.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                <span className="text-ink-dim">{item.completed}</span>
                <span className="text-ink font-medium w-9 text-right">{item.sharePercent}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
