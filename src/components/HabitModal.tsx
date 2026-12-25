import { useEffect, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import type { Category, Habit, HabitType, ScheduleType } from '../types/habit';
import { COLOR_PALETTE, getHabitIcon, ICON_OPTIONS } from '../utils/icons';
import { WEEKDAY_SHORT } from '../utils/dates';

interface QuickTemplate {
  label: string;
  name: string;
  icon: string;
  color: string;
  type: HabitType;
  target: number;
  unit?: string;
  scheduleType: ScheduleType;
  keywords: string[];
}

const QUICK_TEMPLATES: QuickTemplate[] = [
  { label: 'Water', name: 'Drink 8 glasses of water', icon: 'droplets', color: '#3B82F6', type: 'quantity', target: 8, unit: 'glasses', scheduleType: 'daily', keywords: ['health', 'lifestyle', 'everyday'] },
  { label: 'Study', name: 'Focused study session', icon: 'book', color: '#8B5CF6', type: 'duration', target: 45, unit: 'min', scheduleType: 'daily', keywords: ['study', 'learning', 'deep'] },
  { label: 'Walk', name: 'Outdoor walk', icon: 'footprints', color: '#10B981', type: 'duration', target: 25, unit: 'min', scheduleType: 'daily', keywords: ['movement', 'health', 'lifestyle'] },
  { label: 'Read', name: 'Read 15 pages', icon: 'book', color: '#F59E0B', type: 'quantity', target: 15, unit: 'pages', scheduleType: 'daily', keywords: ['learning', 'study', 'mind'] },
  { label: 'Sleep', name: 'Sleep before 23:00', icon: 'moon', color: '#6366F1', type: 'boolean', target: 1, scheduleType: 'daily', keywords: ['health', 'lifestyle', 'mind'] },
  { label: 'Skincare', name: 'Morning & night skincare', icon: 'sparkles', color: '#EC4899', type: 'boolean', target: 1, scheduleType: 'daily', keywords: ['lifestyle', 'health', 'everyday'] },
  { label: 'Journal', name: 'Quick daily reflection', icon: 'heart', color: '#14B8A6', type: 'boolean', target: 1, scheduleType: 'daily', keywords: ['mind', 'faith', 'lifestyle'] },
];

function getContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#09090B' : '#FFFFFF';
}

interface HabitModalProps {
  open: boolean;
  editingHabit: Habit | null;
  categories: Category[];
  onClose: () => void;
  onSave: (
    data: Omit<Habit, 'id' | 'order' | 'archived' | 'paused' | 'pausedRanges' | 'createdAt'> & {
      createdAt?: string;
    }
  ) => void;
}

export function HabitModal({
  open,
  editingHabit,
  categories,
  onClose,
  onSave,
}: HabitModalProps) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'cat-health');
  const [icon, setIcon] = useState<string>('target');
  const [color, setColor] = useState<string>('#10B981');
  const [type, setType] = useState<HabitType>('boolean');
  const [target, setTarget] = useState<number>(1);
  const [unit, setUnit] = useState<string>('times');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('daily');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weeklyTarget, setWeeklyTarget] = useState<number>(4);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setNotes(editingHabit.notes ?? '');
      setCategoryId(editingHabit.categoryId);
      setIcon(editingHabit.icon);
      setColor(editingHabit.color);
      setType(editingHabit.type);
      setTarget(editingHabit.target);
      setUnit(editingHabit.unit ?? (editingHabit.type === 'duration' ? 'min' : 'times'));
      setScheduleType(editingHabit.schedule.type);
      setDaysOfWeek(editingHabit.schedule.daysOfWeek ?? [1, 2, 3, 4, 5]);
      setWeeklyTarget(editingHabit.schedule.weeklyTarget ?? 4);
    } else {
      setName('');
      setNotes('');
      setCategoryId(categories[0]?.id ?? 'cat-health');
      setIcon('target');
      setColor('#10B981');
      setType('boolean');
      setTarget(1);
      setUnit('glasses');
      setScheduleType('daily');
      setDaysOfWeek([1, 2, 3, 4, 5]);
      setWeeklyTarget(4);
    }
    setError(null);
  }, [open, editingHabit, categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const toggleDay = (dayIdx: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const applyTemplate = (tpl: QuickTemplate) => {
    setName(tpl.name);
    setIcon(tpl.icon);
    setColor(tpl.color);
    setType(tpl.type);
    setTarget(tpl.target);
    setUnit(tpl.unit ?? 'times');
    setScheduleType(tpl.scheduleType);
    const matchedCat = categories.find((c) => {
      const lower = c.name.toLowerCase();
      return tpl.keywords.some((kw) => lower.includes(kw));
    });
    if (matchedCat) setCategoryId(matchedCat.id);
    if (error) setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a habit name.');
      return;
    }
    if (type !== 'boolean' && (!Number.isFinite(target) || target <= 0)) {
      setError('Daily target must be greater than zero.');
      return;
    }
    if (scheduleType === 'custom' && daysOfWeek.length === 0) {
      setError('Select at least one day of the week.');
      return;
    }

    onSave({
      name: trimmed,
      notes: notes.trim() || undefined,
      categoryId,
      icon,
      color,
      type,
      target: type === 'boolean' ? 1 : target,
      unit: type === 'boolean' ? undefined : unit.trim() || (type === 'duration' ? 'min' : 'times'),
      schedule: {
        type: scheduleType,
        ...(scheduleType === 'custom' ? { daysOfWeek } : {}),
        ...(scheduleType === 'weekly' ? { weeklyTarget } : {}),
      },
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="habit-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 backdrop-blur-sm"
            style={{ backgroundColor: 'var(--bg-backdrop)' }}
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[26px] ui-panel border ui-line shadow-2xl pb-safe"
          >
            <div
              className="sticky top-0 z-10 backdrop-blur-md border-b ui-line"
              style={{ backgroundColor: 'color-mix(in srgb, var(--bg-panel) 94%, transparent)' }}
            >
              <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                <span className="w-10 h-1 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
              </div>
              <div className="flex items-center justify-between px-6 py-4">
                <h2 id="habit-modal-title" className="text-lg font-semibold text-ink">
                  {editingHabit ? 'Edit Habit' : 'New Habit'}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl border text-xs"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--danger) 10%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--danger) 28%, transparent)',
                    color: 'var(--danger)',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Quick 1-tap starter ideas for new habits */}
              {!editingHabit && (
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-ink-muted">Quick ideas</span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TEMPLATES.map((tpl) => {
                      const active = name === tpl.name;
                      return (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--accent-soft)',
                                  borderColor: 'color-mix(in srgb, var(--accent) 45%, transparent)',
                                  color: 'var(--accent)',
                                }
                              : {
                                  backgroundColor: 'var(--bg-control)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--ink-muted)',
                                }
                          }
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: tpl.color }}
                          />
                          {tpl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Name */}
              <div className="space-y-1.5">
                <label htmlFor="habit-name-input" className="block text-xs font-medium text-ink-muted">
                  Habit name
                </label>
                <input
                  id="habit-name-input"
                  type="text"
                  autoFocus={typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. Morning Walk, Deep Work, Read 20 Pages"
                  maxLength={80}
                  className="w-full px-4 py-3 rounded-xl ui-input text-sm focus:outline-none"
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label htmlFor="habit-category-select" className="block text-xs font-medium text-ink-muted">
                  Category
                </label>
                <select
                  id="habit-category-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl ui-input text-sm focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tracking Type */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-ink-muted">Tracking type</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'boolean', label: 'Yes / No', desc: 'Simple check' },
                      { id: 'quantity', label: 'Quantity', desc: 'Count target' },
                      { id: 'duration', label: 'Duration', desc: 'Time target' },
                    ] as const
                  ).map((opt) => {
                    const active = type === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setType(opt.id);
                          if (opt.id === 'duration') {
                            setUnit('min');
                            if (target < 5) setTarget(20);
                          } else if (opt.id === 'quantity') {
                            if (unit === 'min') setUnit('glasses');
                            if (target < 2) setTarget(8);
                          }
                        }}
                        className="px-3 py-2.5 rounded-xl text-left border transition-colors"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'color-mix(in srgb, var(--accent) 45%, transparent)',
                                color: 'var(--ink)',
                              }
                            : {
                                backgroundColor: 'var(--bg-control)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--ink-muted)',
                              }
                        }
                      >
                        <div className="text-xs font-semibold">{opt.label}</div>
                        <div className="text-[11px] text-ink-dim mt-0.5">{opt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target & Unit */}
              {type !== 'boolean' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="habit-target-input" className="block text-xs font-medium text-ink-muted">
                      Daily target
                    </label>
                    <input
                      id="habit-target-input"
                      type="number"
                      min={1}
                      step="any"
                      value={target}
                      onChange={(e) => setTarget(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl ui-input text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="habit-unit-input" className="block text-xs font-medium text-ink-muted">
                      Unit
                    </label>
                    <input
                      id="habit-unit-input"
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder={type === 'duration' ? 'min' : 'pages'}
                      maxLength={20}
                      className="w-full px-4 py-2.5 rounded-xl ui-input text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Schedule */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-ink-muted">Schedule</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'daily', label: 'Daily' },
                      { id: 'custom', label: 'Specific Days' },
                      { id: 'weekly', label: 'Weekly Goal' },
                    ] as const
                  ).map((opt) => {
                    const active = scheduleType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScheduleType(opt.id)}
                        className="px-3 py-2 rounded-xl text-xs font-medium border transition-colors"
                        style={
                          active
                            ? {
                                backgroundColor: 'color-mix(in srgb, var(--accent-secondary) 14%, transparent)',
                                borderColor: 'color-mix(in srgb, var(--accent-secondary) 45%, transparent)',
                                color: 'var(--ink)',
                              }
                            : {
                                backgroundColor: 'var(--bg-control)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--ink-muted)',
                              }
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {scheduleType === 'custom' && (
                  <div className="grid grid-cols-7 gap-1.5 pt-1">
                    {WEEKDAY_SHORT.map((lbl, idx) => {
                      const active = daysOfWeek.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => toggleDay(idx)}
                          aria-pressed={active}
                          className="py-2 rounded-lg text-xs font-medium transition-colors"
                          style={
                            active
                              ? { backgroundColor: 'var(--accent-secondary)', color: '#FFFFFF' }
                              : { backgroundColor: 'var(--bg-control)', color: 'var(--ink-muted)' }
                          }
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                )}

                {scheduleType === 'weekly' && (
                  <div
                    className="flex items-center justify-between px-4 py-3 rounded-xl border ui-line"
                    style={{ backgroundColor: 'var(--bg-control)' }}
                  >
                    <span className="text-xs text-ink-muted">Times per week</span>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setWeeklyTarget(n)}
                          className="w-8 h-8 rounded-lg font-mono text-xs font-semibold transition-colors"
                          style={
                            weeklyTarget === n
                              ? { backgroundColor: 'var(--accent-secondary)', color: '#FFFFFF' }
                              : { backgroundColor: 'var(--bg-control-hover)', color: 'var(--ink-muted)' }
                          }
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {scheduleType !== 'daily' && (
                  <p className="text-[11px] text-ink-dim">
                    Rest days never break your streak.
                  </p>
                )}
              </div>

              {/* Color picker */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-ink-muted">Accent color</span>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTE.map((c) => {
                    const selected = color === c.value;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setColor(c.value)}
                        aria-label={`Color ${c.name}`}
                        aria-pressed={selected}
                        className={`w-8 h-8 rounded-full transition-transform ${
                          selected ? 'scale-110' : 'hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: c.value,
                          boxShadow: selected
                            ? `0 0 0 2px var(--bg-panel), 0 0 0 4px var(--ink)`
                            : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Icon picker */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-ink-muted">Icon</span>
                <div className="grid grid-cols-7 sm:grid-cols-11 gap-1.5">
                  {ICON_OPTIONS.map((key) => {
                    const IconComp = getHabitIcon(key);
                    const selected = icon === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setIcon(key)}
                        aria-label={`Icon ${key}`}
                        aria-pressed={selected}
                        className={`h-9 rounded-xl flex items-center justify-center transition-colors ${
                          selected ? '' : 'ui-control'
                        }`}
                        style={
                          selected
                            ? { backgroundColor: color, color: getContrastInk(color) }
                            : undefined
                        }
                      >
                        <IconComp className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label htmlFor="habit-notes-input" className="block text-xs font-medium text-ink-muted">
                  Notes (optional)
                </label>
                <textarea
                  id="habit-notes-input"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cue, reminder, or why this habit matters..."
                  maxLength={500}
                  className="w-full px-4 py-2.5 rounded-xl ui-input text-sm resize-none"
                />
              </div>
            </div>

            <div
              className="sticky bottom-0 flex items-center justify-end gap-2.5 px-6 py-4 backdrop-blur-md border-t ui-line"
              style={{ backgroundColor: 'color-mix(in srgb, var(--bg-panel) 94%, transparent)' }}
            >
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold transition-colors"
              >
                {editingHabit ? 'Save Changes' : 'Create Habit'}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
