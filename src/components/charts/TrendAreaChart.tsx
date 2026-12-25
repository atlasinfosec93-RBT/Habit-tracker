import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { TrendPoint } from '../../utils/analytics';

interface TrendAreaChartProps {
  points: TrendPoint[];
  accentColor?: string;
  height?: number;
  id?: string;
}

/**
 * Generates a smooth monotone cubic bezier SVG path through data points
 * so curves never overshoot below 0% or above 100%.
 */
function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  const n = coords.length;
  const slopes: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    const dx = coords[i + 1].x - coords[i].x;
    slopes[i] = dx === 0 ? 0 : (coords[i + 1].y - coords[i].y) / dx;
  }

  const tangents: number[] = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (coords[i + 1].x - coords[i].x) / 3;
    const cp1x = coords[i].x + dx;
    const cp1y = coords[i].y + tangents[i] * dx;
    const cp2x = coords[i + 1].x - dx;
    const cp2y = coords[i + 1].y - tangents[i + 1] * dx;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${coords[i + 1].x.toFixed(2)} ${coords[i + 1].y.toFixed(2)}`;
  }
  return d;
}

export function TrendAreaChart({
  points,
  accentColor = '#3B82F6',
  height = 220,
  id = 'trend',
}: TrendAreaChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const viewW = 640;
  const padL = 38;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const innerW = viewW - padL - padR;
  const innerH = height - padT - padB;

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((p, idx) => {
      const x =
        points.length === 1
          ? padL + innerW / 2
          : padL + (idx / (points.length - 1)) * innerW;
      const y = padT + innerH - (Math.max(0, Math.min(100, p.rate)) / 100) * innerH;
      return { x, y, point: p };
    });
  }, [points, innerW, innerH]);

  const linePath = useMemo(() => buildSmoothPath(coords), [coords]);
  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    const last = coords[coords.length - 1];
    const first = coords[0];
    const bottomY = padT + innerH;
    return `${linePath} L ${last.x.toFixed(2)} ${bottomY.toFixed(2)} L ${first.x.toFixed(2)} ${bottomY.toFixed(2)} Z`;
  }, [coords, linePath, innerH]);

  const active = hoveredIdx !== null ? coords[hoveredIdx] : null;
  const gradId = `cadence-area-${id}`;

  if (points.length === 0) {
    return (
      <div className="flex items-center justify-center text-sm text-ink-dim" style={{ height }}>
        No completion history yet
      </div>
    );
  }

  // Decide label stride so x-axis never collides
  const stride = points.length > 10 ? 2 : 1;

  return (
    <div className="relative w-full">
      {active && (
        <div className="flex items-center justify-between text-xs mb-2 min-h-[20px]">
          <span className="text-ink-muted">
            <strong className="text-ink font-medium">{active.point.sublabel}</strong>
          </span>
          <span className="font-mono font-semibold tabular-nums" style={{ color: accentColor }}>
            {active.point.rate}%
          </span>
        </div>
      )}
      {!active && (
        <div className="flex items-center justify-between text-xs mb-2 min-h-[20px] text-ink-dim">
          <span>Hover or focus points to inspect exact values</span>
          <span className="font-mono tabular-nums text-ink-muted">
            Peak {Math.max(...points.map((p) => p.rate))}%
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${viewW} ${height}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label="Completion rate trend chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 25, 50, 75, 100].map((val) => {
          const y = padT + innerH - (val / 100) * innerH;
          return (
            <g key={val}>
              <line
                x1={padL}
                x2={viewW - padR}
                y1={y}
                y2={y}
                stroke="var(--chart-grid)"
                strokeDasharray={val === 0 ? undefined : '3 5'}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="text-[10px]"
                style={{ fontFamily: 'JetBrains Mono, monospace', fill: 'var(--ink-dim)' }}
              >
                {val}%
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        <motion.path
          d={areaPath}
          fill={`url(#${gradId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.55 }}
        />

        {/* Smooth line */}
        <motion.path
          d={linePath}
          fill="none"
          stroke={accentColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0.5 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Hover guide line */}
        {active && (
          <line
            x1={active.x}
            x2={active.x}
            y1={padT}
            y2={padT + innerH}
            stroke="var(--border-strong)"
            strokeDasharray="3 4"
          />
        )}

        {/* Interactive data points */}
        {coords.map((c, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g key={c.point.key}>
              {(coords.length - 1 - idx) % stride === 0 && (
                <text
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="text-[10px] transition-colors"
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fill: isHovered ? 'var(--ink)' : 'var(--ink-dim)',
                  }}
                >
                  {c.point.label}
                </text>
              )}

              <circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 6 : 3.5}
                fill={isHovered ? accentColor : 'var(--bg-panel)'}
                stroke={accentColor}
                strokeWidth={isHovered ? 2.5 : 2}
                className="transition-all duration-150"
              />

              {/* Generous invisible hit area */}
              <rect
                x={c.x - Math.max(12, innerW / Math.max(2, coords.length) / 2)}
                y={padT}
                width={Math.max(24, innerW / Math.max(2, coords.length))}
                height={innerH + 16}
                fill="transparent"
                className="cursor-pointer outline-none"
                tabIndex={0}
                aria-label={`${c.point.sublabel}: ${c.point.rate}%`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
