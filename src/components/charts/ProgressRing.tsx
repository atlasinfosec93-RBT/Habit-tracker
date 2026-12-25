import { useState } from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from './AnimatedNumber';

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  secondaryColor?: string;
  label?: string;
  sublabel?: string;
  showPercent?: boolean;
  id?: string;
}

export function ProgressRing({
  percentage,
  size = 168,
  strokeWidth = 14,
  color = '#10B981',
  secondaryColor = '#34D399',
  label,
  sublabel,
  showPercent = true,
  id = 'main-ring',
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const gradId = `cadence-ring-grad-${id}`;
  const glowId = `cadence-ring-glow-${id}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label ? label + ': ' : ''}${clamped}% complete`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={secondaryColor} />
          </linearGradient>
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />

        {/* Animated progress arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          filter={clamped > 0 ? `url(#${glowId})` : undefined}
        />
      </svg>

      {showPercent && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none select-none">
          <div className="font-mono text-3xl font-semibold tracking-tight text-ink">
            <AnimatedNumber value={clamped} suffix="%" />
          </div>
          {sublabel && (
            <span className="mt-1 text-xs font-medium text-ink-muted">{sublabel}</span>
          )}
        </div>
      )}
    </div>
  );
}

export interface ConcentricRingItem {
  id: string;
  name: string;
  color: string;
  rate: number;
  completed: number;
  scheduled: number;
}

interface ConcentricRingsProps {
  items: ConcentricRingItem[];
  size?: number;
}

export function ConcentricRings({ items, size = 216 }: ConcentricRingsProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const topItems = items.slice(0, 4);
  const strokeWidth = 8.5;
  const gap = 5.5;
  const center = size / 2;

  const activeItem = topItems.find((i) => i.id === hoveredId) ?? topItems[0];

  if (topItems.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center text-sm text-ink-dim"
        style={{ height: size }}
      >
        No category activity yet
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div
        className="relative shrink-0"
        style={{ width: size, height: size }}
        onMouseLeave={() => setHoveredId(null)}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {topItems.map((item, idx) => {
            const radius = center - strokeWidth / 2 - idx * (strokeWidth + gap) - 3;
            if (radius <= 24) return null;
            const circ = 2 * Math.PI * radius;
            const clamped = Math.max(0, Math.min(100, item.rate));
            const offset = circ - (clamped / 100) * circ;
            const dimmed = hoveredId !== null && hoveredId !== item.id;

            return (
              <g
                key={item.id}
                onMouseEnter={() => setHoveredId(item.id)}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: dimmed ? 0.3 : 1 }}
              >
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth={strokeWidth}
                />
                <motion.circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  initial={{ strokeDashoffset: circ }}
                  animate={{ strokeDashoffset: offset }}
                  transition={{ duration: 0.78, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                />
              </g>
            );
          })}
        </svg>

        {activeItem && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-10">
            <span className="font-mono text-lg font-semibold text-ink tabular-nums leading-none">
              {activeItem.rate}%
            </span>
            <span className="mt-1 text-[10px] font-medium text-ink-muted truncate max-w-[74px]">
              {activeItem.name}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {topItems.map((item) => {
          const isHovered = hoveredId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              style={{
                backgroundColor: isHovered ? 'var(--bg-control-hover)' : 'transparent',
              }}
              className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm font-medium text-ink truncate">{item.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                <span className="text-ink-dim">
                  {item.completed}/{item.scheduled}
                </span>
                <span className="text-ink font-medium w-9 text-right">{item.rate}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
