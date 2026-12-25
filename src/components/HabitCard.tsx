import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Flame,
  Minus,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type { Category, Habit, HabitEntry } from '../types/habit';
import { getHabitIcon } from '../utils/icons';
import {
  calculateCurrentStreak,
  formatScheduleLabel,
  getHabitProgressRatio,
  getWeeklyQuotaProgress,
  isHabitCompletedOnDate,
  isHabitPausedOnDate,
} from '../utils/streaks';

function getCheckTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#09090B' : '#FFFFFF';
}

interface HabitCardProps {
  habit: Habit;
  category?: Category;
  entry?: HabitEntry;
  dateKey: string;
  records: Record<string, Record<string, HabitEntry>>;
  weekStartsOn: 0 | 1;
  compact?: boolean;
  onToggle: () => void;
  onIncrement: (delta: number) => void;
  onSetValue: (value: number) => void;
  onSaveNote: (note: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePause?: () => void;
}

const BURST_DOTS = [
  { x: -26, y: -22, s: 1.0 },
  { x: 0, y: -34, s: 1.15 },
  { x: 26, y: -22, s: 0.95 },
  { x: 34, y: 2, s: 0.85 },
  { x: -34, y: 4, s: 0.9 },
  { x: 22, y: 24, s: 0.8 },
  { x: -20, y: 26, s: 0.85 },
  { x: 10, y: -28, s: 0.7 },
];

export function HabitCard({
  habit,
  category,
  entry,
  dateKey,
  records,
  weekStartsOn,
  compact = false,
  onToggle,
  onIncrement,
  onSetValue,
  onSaveNote,
  onEdit,
  onDelete,
  onTogglePause,
}: HabitCardProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(entry?.note ?? '');
  const [burstKey, setBurstKey] = useState(0);

  const Icon = getHabitIcon(habit.icon);
  const completed = isHabitCompletedOnDate(habit, records, dateKey);
  const pausedToday = habit.paused || isHabitPausedOnDate(habit, dateKey);
  const ratio = getHabitProgressRatio(habit, entry);
  const percent = Math.round(ratio * 100);
  const streak = calculateCurrentStreak(habit, records, dateKey, weekStartsOn);
  const weeklyQuota =
    habit.schedule.type === 'weekly'
      ? getWeeklyQuotaProgress(habit, records, dateKey, weekStartsOn)
      : null;

  const stepSize = habit.type === 'duration' ? (habit.target >= 45 ? 15 : 5) : 1;
  const currentValue = entry?.value ?? 0;

  const handleToggleWithBurst = () => {
    if (!completed && !pausedToday) {
      setBurstKey((k) => k + 1);
    }
    onToggle();
  };

  const handleOpenNote = () => {
    setNoteDraft(entry?.note ?? '');
    setNoteOpen((prev) => !prev);
    setMobileMenuOpen(false);
  };

  const handleSaveNote = () => {
    onSaveNote(noteDraft);
    setNoteOpen(false);
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, scale: burstKey > 0 ? [1, 1.012, 1] : 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={`card-surface-interactive rounded-[22px] sm:rounded-[24px] ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      } flex flex-col gap-3.5 ${pausedToday ? 'opacity-65' : ''}`}
      style={
        completed && !pausedToday
          ? {
              borderColor: `color-mix(in srgb, ${habit.color} 32%, var(--border-subtle))`,
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-3">
        {/* Left: icon + metadata */}
        <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
          <div
            className="w-11 h-11 rounded-[15px] flex items-center justify-center shrink-0 transition-transform duration-200"
            style={{
              backgroundColor: `${habit.color}20`,
              color: habit.color,
            }}
          >
            <Icon className="w-5 h-5" strokeWidth={1.9} />
          </div>

          <div className="min-w-0 flex-1 pt-0.5">
            <h3
              className={`text-[15px] font-semibold tracking-tight truncate transition-colors ${
                completed ? 'text-ink/85' : 'text-ink'
              }`}
            >
              {habit.name}
            </h3>

            {/* Unboxed metadata with subtle typographic separators */}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-muted">
              {category && <span>{category.name}</span>}
              {category && <span aria-hidden="true" className="text-ink-dim">·</span>}
              <span>{formatScheduleLabel(habit)}</span>
              {habit.type !== 'boolean' && (
                <>
                  <span aria-hidden="true" className="text-ink-dim">·</span>
                  <span className="font-mono tabular-nums text-ink-muted">
                    {currentValue}/{habit.target} {habit.unit ?? (habit.type === 'duration' ? 'min' : '')}
                  </span>
                </>
              )}
              {pausedToday && (
                <>
                  <span aria-hidden="true" className="text-ink-dim">·</span>
                  <span style={{ color: 'var(--warning)' }}>Paused</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: quick completion control with micro-burst */}
        <div className="flex items-center gap-2 shrink-0">
          {habit.type !== 'boolean' && !pausedToday && (
            <div className="hidden sm:flex items-center gap-1 mr-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => onIncrement(-stepSize)}
                disabled={currentValue <= 0}
                aria-label={`Decrease ${habit.name} by ${stepSize}`}
                className="w-8 h-8 rounded-full flex items-center justify-center ui-control disabled:opacity-30 transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => onIncrement(stepSize)}
                aria-label={`Increase ${habit.name} by ${stepSize}`}
                className="w-8 h-8 rounded-full flex items-center justify-center ui-control transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          )}

          <div className="relative">
            {/* Local radial micro-sparkle burst on check completion */}
            <AnimatePresence>
              {burstKey > 0 && (
                <div
                  key={burstKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {BURST_DOTS.map((d, i) => (
                    <motion.span
                      key={i}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                      animate={{ x: d.x, y: d.y, scale: [0, d.s * 1.15, 0], opacity: [1, 0.85, 0] }}
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      className="w-1.5 h-1.5 rounded-full absolute"
                      style={{ backgroundColor: habit.color }}
                    />
                  ))}
                  <motion.span
                    initial={{ scale: 0.72, opacity: 0.6 }}
                    animate={{ scale: 1.75, opacity: 0 }}
                    transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                    className="w-11 h-11 rounded-[16px] absolute border-2"
                    style={{ borderColor: habit.color }}
                  />
                </div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.86 }}
              onClick={handleToggleWithBurst}
              disabled={pausedToday}
              aria-label={
                completed
                  ? `Mark "${habit.name}" incomplete`
                  : `Mark "${habit.name}" complete`
              }
              aria-pressed={completed}
              className={`relative z-10 w-12 h-12 sm:w-11 sm:h-11 rounded-[16px] sm:rounded-[15px] flex items-center justify-center transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
                completed ? 'shadow-lg' : 'ui-control border ui-line'
              }`}
              style={
                completed
                  ? {
                      backgroundColor: habit.color,
                      color: getCheckTextColor(habit.color),
                      boxShadow: `0 8px 22px -6px ${habit.color}99`,
                    }
                  : undefined
              }
            >
              <AnimatePresence mode="wait" initial={false}>
                {completed ? (
                  <motion.span
                    key="checked"
                    initial={{ scale: 0.35, opacity: 0, rotate: -18 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 560, damping: 24 }}
                  >
                    <Check className="w-5 h-5" strokeWidth={2.75} />
                  </motion.span>
                ) : (
                  <motion.span
                    key="unchecked"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="text-xs font-mono font-semibold tabular-nums"
                  >
                    {habit.type === 'boolean' ? <Check className="w-4 h-4 opacity-45" /> : `${percent}%`}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Rounded progress bar + mobile spacious stepper controls */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className="h-2.5 sm:h-2 flex-1 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--ring-track)' }}
          >
            <motion.div
              initial={false}
              animate={{
                scaleX: weeklyQuota ? Math.min(1, weeklyQuota.completed / weeklyQuota.target) : ratio,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 28, mass: 0.8 }}
              style={{
                transformOrigin: 'left',
                backgroundColor: habit.color,
              }}
              className="h-full w-full rounded-full"
            />
          </div>

          {/* Dedicated spacious mobile stepper buttons beside the bar */}
          {habit.type !== 'boolean' && !pausedToday && (
            <div className="flex sm:hidden items-center gap-1.5 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={() => onIncrement(-stepSize)}
                disabled={currentValue <= 0}
                aria-label={`Decrease ${habit.name}`}
                className="w-9 h-9 rounded-xl ui-control border ui-line flex items-center justify-center disabled:opacity-30"
              >
                <Minus className="w-3.5 h-3.5" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={() => onIncrement(stepSize)}
                aria-label={`Increase ${habit.name}`}
                className="w-9 h-9 rounded-xl ui-control border ui-line flex items-center justify-center"
              >
                <Plus className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          )}
        </div>

        {/* Footer metadata + uncluttered action affordances */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 text-ink-muted min-w-0">
            <motion.span
              key={streak}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.25 }}
              className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap"
            >
              <Flame
                className="w-3.5 h-3.5"
                style={{ color: streak > 0 ? 'var(--warning)' : 'var(--ink-dim)' }}
              />
              <span className={streak > 0 ? 'text-ink font-medium' : 'text-ink-dim'}>
                {streak}
                {habit.schedule.type === 'weekly' ? 'w' : 'd'}
              </span>
            </motion.span>

            {weeklyQuota && (
              <span className="font-mono tabular-nums text-ink-muted whitespace-nowrap">
                {weeklyQuota.completed}/{weeklyQuota.target} this week
              </span>
            )}

            {entry?.note && (
              <span className="truncate text-ink-dim" title={entry.note}>
                · {entry.note}
              </span>
            )}
          </div>

          {/* Desktop 1-tap inline actions */}
          <div className="hidden sm:flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenNote}
              aria-label={`Add note for "${habit.name}"`}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                noteOpen || entry?.note ? '' : 'text-ink-dim hover:text-ink hover:bg-surface-hover'
              }`}
              style={
                noteOpen || entry?.note
                  ? {
                      color: 'var(--info)',
                      backgroundColor: 'color-mix(in srgb, var(--info) 12%, transparent)',
                    }
                  : undefined
              }
            >
              <StickyNote className="w-3.5 h-3.5" />
            </button>

            {onTogglePause && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={pausedToday ? `Resume "${habit.name}"` : `Pause "${habit.name}"`}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover transition-colors"
              >
                {pausedToday ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            )}

            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit "${habit.name}"`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onDelete}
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

          {/* Mobile clean overflow trigger */}
          <div className="flex sm:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleOpenNote}
              aria-label={`Add note for "${habit.name}"`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink"
              style={
                noteOpen || entry?.note
                  ? {
                      color: 'var(--info)',
                      backgroundColor: 'color-mix(in srgb, var(--info) 12%, transparent)',
                    }
                  : undefined
              }
            >
              <StickyNote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((v) => !v);
                setNoteOpen(false);
              }}
              aria-expanded={mobileMenuOpen}
              aria-label={`More actions for "${habit.name}"`}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                mobileMenuOpen ? 'ui-control-active' : 'text-ink-dim hover:text-ink'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable mobile quick actions bar */}
      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="sm:hidden overflow-hidden"
          >
            <div className="pt-2.5 border-t ui-line grid grid-cols-3 gap-2">
              {onTogglePause && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onTogglePause();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl ui-control text-xs font-medium text-ink"
                >
                  {pausedToday ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {pausedToday ? 'Resume' : 'Pause'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onEdit();
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl ui-control text-xs font-medium text-ink"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onDelete();
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium border"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--danger) 10%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--danger) 25%, transparent)',
                  color: 'var(--danger)',
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable quick note & exact value editor */}
      <AnimatePresence initial={false}>
        {noteOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-3 border-t ui-line flex flex-col gap-2.5">
              {habit.type !== 'boolean' && (
                <div className="flex items-center gap-2">
                  <label htmlFor={`val-${habit.id}`} className="text-xs text-ink-muted whitespace-nowrap">
                    Exact value
                  </label>
                  <input
                    id={`val-${habit.id}`}
                    type="number"
                    min={0}
                    step="any"
                    value={currentValue}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) onSetValue(v);
                    }}
                    className="w-24 px-2.5 py-1.5 rounded-lg ui-input text-xs font-mono tabular-nums"
                  />
                  <span className="text-xs text-ink-dim">
                    / {habit.target} {habit.unit ?? (habit.type === 'duration' ? 'min' : '')}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveNote();
                  }}
                  placeholder="Optional reflection or context..."
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl ui-input text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Save
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
