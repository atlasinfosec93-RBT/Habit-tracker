import { useMemo, useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Clock, Coffee, Plus, RotateCcw, Sun, Trash2, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import type { SchoolSession } from '../types/habit';
import {
  DEFAULT_ALGERIA_SCHEDULE,
  SCHOOL_DAYS_DZ,
  SCHOOL_HOURS,
  SUBJECT_COLORS,
} from '../utils/algeriaPack';
import { getWeekday } from '../utils/dates';
import { COLOR_PALETTE } from '../utils/icons';

function parseHour(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) + (m || 0) / 60;
}

function durationHours(s: SchoolSession): number {
  return Math.max(0.5, parseHour(s.endTime) - parseHour(s.startTime));
}

export function StudyScheduleView() {
  const {
    workspace,
    todayKey,
    addSchoolSession,
    updateSchoolSession,
    deleteSchoolSession,
    resetDefaultAlgeriaSchedule,
    loadAlgeriaPack,
  } = useHabits();

  const sessions = workspace.schedule && workspace.schedule.length > 0
    ? workspace.schedule
    : [];

  const todayDow = getWeekday(todayKey);
  const initialDay = todayDow >= 0 && todayDow <= 4 ? todayDow : 0;
  const [mobileDay, setMobileDay] = useState<number>(initialDay);
  const [mobileViewMode, setMobileViewMode] = useState<'day' | 'week'>('day');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolSession | null>(null);
  const [subject, setSubject] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<number>(0);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:00');
  const [color, setColor] = useState('#3B82F6');
  const [note, setNote] = useState('');

  const totalWeeklyHours = useMemo(
    () => sessions.reduce((acc, s) => acc + durationHours(s), 0),
    [sessions]
  );

  const todayClasses = useMemo(
    () =>
      sessions
        .filter((s) => s.dayOfWeek === todayDow)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [sessions, todayDow]
  );

  const selectedDaySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.dayOfWeek === mobileDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [sessions, mobileDay]
  );

  const selectedDayHours = useMemo(
    () => selectedDaySessions.reduce((acc, s) => acc + durationHours(s), 0),
    [selectedDaySessions]
  );

  const morningSessions = selectedDaySessions.filter((s) => parseHour(s.startTime) < 12);
  const afternoonSessions = selectedDaySessions.filter((s) => parseHour(s.startTime) >= 12);

  const subjectHours = useMemo(() => {
    const map = new Map<string, { subject: string; hours: number; color: string }>();
    for (const s of sessions) {
      const existing = map.get(s.subject);
      const h = durationHours(s);
      if (existing) {
        existing.hours += h;
      } else {
        map.set(s.subject, { subject: s.subject, hours: h, color: s.color });
      }
    }
    return [...map.values()].sort((a, b) => b.hours - a.hours);
  }, [sessions]);

  const openAdd = (day = 0, hour = '08:00') => {
    const startIdx = SCHOOL_HOURS.indexOf(hour as typeof SCHOOL_HOURS[number]);
    const nextHour = startIdx >= 0 && startIdx < SCHOOL_HOURS.length - 1 ? SCHOOL_HOURS[startIdx + 1] : '09:00';
    setEditing(null);
    setSubject('');
    setDayOfWeek(day);
    setStartTime(hour);
    setEndTime(nextHour);
    setColor('#3B82F6');
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (session: SchoolSession) => {
    setEditing(session);
    setSubject(session.subject);
    setDayOfWeek(session.dayOfWeek);
    setStartTime(session.startTime);
    setEndTime(session.endTime);
    setColor(session.color);
    setNote(session.note ?? '');
    setModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = subject.trim();
    if (!trimmed) return;
    const validEnd = endTime > startTime ? endTime : `${String(Math.min(18, parseInt(startTime, 10) + 1)).padStart(2, '0')}:00`;
    if (editing) {
      updateSchoolSession(editing.id, {
        subject: trimmed,
        dayOfWeek,
        startTime,
        endTime: validEnd,
        color,
        note: note.trim() || undefined,
      });
    } else {
      addSchoolSession({
        subject: trimmed,
        dayOfWeek,
        startTime,
        endTime: validEnd,
        color,
        note: note.trim() || undefined,
      });
    }
    setModalOpen(false);
  };

  const hourRows = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
  const selectedDayInfo = SCHOOL_DAYS_DZ.find((d) => d.dayOfWeek === mobileDay) ?? SCHOOL_DAYS_DZ[0];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top summary / actions */}
      <section className="card-surface rounded-[24px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--info)' }} />
            <span>Dimanche – Jeudi · Weekly timetable</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
            {sessions.length === 0
              ? 'Load your school timetable'
              : `${totalWeeklyHours} class hours across ${subjectHours.length} subjects`}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            {todayClasses.length > 0
              ? `Today: ${todayClasses.map((c) => c.subject).join(' · ')}`
              : todayDow === 5 || todayDow === 6
              ? 'Weekend in Algeria (Friday / Saturday) — ideal for your 9-day recap & rest.'
              : 'No classes scheduled today. Tap any block to edit or add tutoring sessions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {sessions.length === 0 ? (
            <button
              type="button"
              onClick={resetDefaultAlgeriaSchedule}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-secondary)' }}
            >
              <RotateCcw className="w-4 h-4" />
              Load Timetable ({DEFAULT_ALGERIA_SCHEDULE.length} classes)
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => loadAlgeriaPack('study')}
                className="px-3.5 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--accent) 34%, transparent)',
                  color: 'var(--accent)',
                }}
              >
                Sync Study Habits
              </button>
              <button
                type="button"
                onClick={resetDefaultAlgeriaSchedule}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl ui-control border ui-line text-xs font-medium transition-colors whitespace-nowrap"
                title="Restore your uploaded handwritten schedule"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => openAdd(mobileDay, '08:00')}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: 'var(--accent-secondary)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Class
              </button>
            </>
          )}
        </div>
      </section>

      {/* Mobile Native Day-by-Day Card View (with Week toggle) */}
      {sessions.length > 0 && (
        <div className="md:hidden space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div
              className="grid grid-cols-5 gap-1 p-1 rounded-2xl border ui-line flex-1"
              style={{ backgroundColor: 'var(--bg-control)' }}
            >
              {SCHOOL_DAYS_DZ.map((d) => {
                const active = mobileDay === d.dayOfWeek;
                const isToday = todayDow === d.dayOfWeek;
                return (
                  <button
                    key={d.dayOfWeek}
                    type="button"
                    onClick={() => setMobileDay(d.dayOfWeek)}
                    className="relative py-2 rounded-xl text-center transition-colors"
                    style={{ color: active ? 'var(--ink)' : 'var(--ink-muted)' }}
                  >
                    {active && (
                      <motion.span
                        layoutId="mobile-schedule-day"
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-xl shadow-sm border ui-line"
                        style={{ backgroundColor: 'var(--bg-panel)' }}
                      />
                    )}
                    <span className="relative z-10 block text-xs font-semibold">
                      {d.label.slice(0, 3)}
                    </span>
                    <span
                      className="relative z-10 block w-1 h-1 rounded-full mx-auto mt-0.5"
                      style={{
                        backgroundColor: isToday ? 'var(--accent)' : 'transparent',
                      }}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setMobileViewMode((v) => (v === 'day' ? 'week' : 'day'))}
              className="px-3 py-2.5 rounded-xl ui-control border ui-line text-xs font-medium text-ink whitespace-nowrap shrink-0"
            >
              {mobileViewMode === 'day' ? 'Week' : 'Day'}
            </button>
          </div>

          {mobileViewMode === 'day' && (
            <motion.section
              key={mobileDay}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <div>
                  <h3 className="text-base font-semibold text-ink">
                    {selectedDayInfo.label} <span className="text-ink-dim font-normal">· {selectedDayInfo.ar}</span>
                  </h3>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {selectedDayHours} {selectedDayHours === 1 ? 'hour' : 'hours'} scheduled
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {mobileDay !== initialDay && (
                    <button
                      type="button"
                      onClick={() => setMobileDay(initialDay)}
                      className="px-2.5 py-1.5 rounded-xl ui-control border ui-line text-xs font-medium text-ink-muted hover:text-ink whitespace-nowrap"
                    >
                      Today
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openAdd(mobileDay, '13:00')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-white text-xs font-semibold whitespace-nowrap"
                    style={{ backgroundColor: 'var(--accent-secondary)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Class
                  </button>
                </div>
              </div>

              {/* Morning classes */}
              {morningSessions.map((session) => (
                <MobileSessionCard key={session.id} session={session} onEdit={openEdit} />
              ))}

              {/* Lunch break card */}
              <div
                className="flex items-center justify-center gap-2 py-2.5 rounded-2xl border border-dashed text-xs text-ink-dim"
                style={{
                  backgroundColor: 'var(--bg-row-hover)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>12:00 – 13:00 · Break</span>
              </div>

              {/* Afternoon classes or Free afternoon */}
              {afternoonSessions.length === 0 ? (
                <div
                  className="card-surface rounded-[22px] p-5 flex items-center gap-3.5 text-sm"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-ink">Free afternoon</div>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Great time for homework, revision, or rest.
                    </p>
                  </div>
                </div>
              ) : (
                afternoonSessions.map((session) => (
                  <MobileSessionCard key={session.id} session={session} onEdit={openEdit} />
                ))
              )}
            </motion.section>
          )}
        </div>
      )}

      {/* Full Weekly Timetable Grid (desktop always, mobile when toggled to Week) */}
      {sessions.length > 0 && (
        <section
          className={`card-surface rounded-[24px] p-4 sm:p-6 overflow-x-auto ${
            mobileViewMode === 'day' ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="min-w-[740px]">
            {/* Day headers */}
            <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] gap-2.5 mb-3">
              <div className="text-[11px] font-medium text-ink-dim flex items-end justify-end pr-2 pb-1">
                Time
              </div>
              {SCHOOL_DAYS_DZ.map((d) => {
                const isToday = todayDow === d.dayOfWeek;
                return (
                  <div
                    key={d.dayOfWeek}
                    className="px-3 py-2 rounded-xl text-center border"
                    style={
                      isToday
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
                    <div
                      className="text-sm font-semibold"
                      style={{ color: isToday ? 'var(--accent)' : 'var(--ink)' }}
                    >
                      {d.label}
                    </div>
                    <div className="text-[11px] text-ink-dim">{d.ar}</div>
                  </div>
                );
              })}
            </div>

            {/* Schedule grid body */}
            <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] gap-2.5">
              {/* Time column */}
              <div className="grid grid-rows-[repeat(9,56px)] gap-2">
                {hourRows.map((hr) => (
                  <div
                    key={hr}
                    className="flex items-start justify-end pr-2 pt-1 font-mono text-[11px] text-ink-dim tabular-nums"
                  >
                    {hr}
                  </div>
                ))}
              </div>

              {/* 5 Day columns */}
              {SCHOOL_DAYS_DZ.map((day) => {
                const daySessions = sessions.filter((s) => s.dayOfWeek === day.dayOfWeek);
                const slotHeight = 56;
                const gapPx = 8;

                return (
                  <div
                    key={day.dayOfWeek}
                    className="relative"
                    style={{ height: `${hourRows.length * slotHeight + (hourRows.length - 1) * gapPx}px` }}
                  >
                    {/* Empty background slots */}
                    <div className="absolute inset-0 grid grid-rows-[repeat(9,56px)] gap-2">
                      {hourRows.map((hr) => {
                        const isLunch = hr === '12:00';
                        const isTueAfternoon = day.dayOfWeek === 2 && parseHour(hr) >= 13;
                        const isWedLate = day.dayOfWeek === 3 && parseHour(hr) >= 15;
                        return (
                          <button
                            key={hr}
                            type="button"
                            onClick={() => openAdd(day.dayOfWeek, hr)}
                            aria-label={`Add class on ${day.label} at ${hr}`}
                            className="rounded-xl border border-dashed transition-colors flex items-center justify-center text-[10px] text-ink-dim hover:border-border-strong"
                            style={{
                              backgroundColor:
                                isLunch || isTueAfternoon || isWedLate
                                  ? 'var(--bg-row-hover)'
                                  : 'transparent',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            {isLunch
                              ? 'Break'
                              : hr === '14:00' && isTueAfternoon && daySessions.every((s) => parseHour(s.endTime) <= 12)
                              ? 'Free afternoon'
                              : ''}
                          </button>
                        );
                      })}
                    </div>

                    {/* Class blocks positioned cleanly */}
                    {daySessions.map((session) => {
                      const startH = parseHour(session.startTime);
                      const endH = parseHour(session.endTime);
                      if (startH < 8 || startH >= 17) return null;
                      const startOffset = startH - 8;
                      const span = Math.max(0.5, Math.min(17 - startH, endH - startH));
                      const topPx = startOffset * (slotHeight + gapPx);
                      const heightPx = span * slotHeight + Math.max(0, span - 1) * gapPx;

                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => openEdit(session)}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                            backgroundColor: `color-mix(in srgb, ${session.color} 16%, var(--bg-panel))`,
                            borderColor: `color-mix(in srgb, ${session.color} 44%, transparent)`,
                          }}
                          className="absolute inset-x-0 z-10 rounded-[14px] border px-3 py-2 text-left flex flex-col justify-between transition-transform duration-150 hover:scale-[1.015] overflow-hidden shadow-sm"
                        >
                          <div className="min-w-0">
                            <div
                              className="text-xs sm:text-[13px] font-semibold truncate"
                              style={{ color: `color-mix(in srgb, ${session.color} 68%, var(--ink))` }}
                            >
                              {session.subject}
                            </div>
                            {session.note && span >= 1.5 && (
                              <div className="text-[10px] text-ink-muted truncate mt-0.5">
                                {session.note}
                              </div>
                            )}
                          </div>
                          <div className="font-mono text-[10px] text-ink-muted tabular-nums flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              {session.startTime}–{session.endTime}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-4 text-xs text-ink-dim text-center">
            Click any class block to modify or delete it, or click an empty slot to add extra tutoring or revision blocks.
          </p>
        </section>
      )}

      {/* Subject hours breakdown */}
      {subjectHours.length > 0 && (
        <section className="card-surface rounded-[24px] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-ink">Weekly Hours by Subject</h3>
            <span className="text-xs font-mono text-ink-dim tabular-nums">{totalWeeklyHours}h total</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {subjectHours.map((item) => (
              <div
                key={item.subject}
                className="p-3.5 rounded-[16px] border ui-line flex flex-col gap-2"
                style={{ backgroundColor: 'var(--bg-control)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink truncate">{item.subject}</span>
                  <span
                    className="font-mono text-xs font-semibold tabular-nums shrink-0"
                    style={{ color: `color-mix(in srgb, ${item.color} 68%, var(--ink))` }}
                  >
                    {item.hours}h
                  </span>
                </div>
                <div
                  className="h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--ring-track)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((item.hours / 5) * 100))}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit Class Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit class session' : 'Add class session'}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 backdrop-blur-sm"
              style={{ backgroundColor: 'var(--bg-backdrop)' }}
            />
            <motion.form
              onSubmit={handleSave}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              className="relative w-full max-w-md rounded-t-[28px] sm:rounded-[26px] ui-panel border ui-line shadow-2xl overflow-hidden pb-safe"
            >
              <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                <span className="w-10 h-1 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
              </div>
              <div className="flex items-center justify-between px-6 py-4 border-b ui-line">
                <h3 className="text-base font-semibold text-ink">
                  {editing ? 'Edit Class' : 'Add Class'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="cls-subject" className="block text-xs font-medium text-ink-muted">
                    Subject
                  </label>
                  <input
                    id="cls-subject"
                    type="text"
                    required
                    autoFocus
                    value={subject}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSubject(val);
                      if (SUBJECT_COLORS[val]) setColor(SUBJECT_COLORS[val]);
                    }}
                    placeholder="e.g. Math, Français, Support Session"
                    className="w-full px-4 py-2.5 rounded-xl ui-input text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cls-day" className="block text-xs font-medium text-ink-muted">
                    Day
                  </label>
                  <select
                    id="cls-day"
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl ui-input text-sm"
                  >
                    {SCHOOL_DAYS_DZ.map((d) => (
                      <option key={d.dayOfWeek} value={d.dayOfWeek}>
                        {d.label} ({d.ar})
                      </option>
                    ))}
                    <option value={5}>Vendredi (الجمعة)</option>
                    <option value={6}>Samedi (السبت)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="cls-start" className="block text-xs font-medium text-ink-muted">
                      Start time
                    </label>
                    <select
                      id="cls-start"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl ui-input text-sm font-mono"
                    >
                      {SCHOOL_HOURS.slice(0, -1).map((hr) => (
                        <option key={hr} value={hr}>
                          {hr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="cls-end" className="block text-xs font-medium text-ink-muted">
                      End time
                    </label>
                    <select
                      id="cls-end"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl ui-input text-sm font-mono"
                    >
                      {SCHOOL_HOURS.slice(1).map((hr) => (
                        <option key={hr} value={hr}>
                          {hr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-ink-muted">Color</span>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setColor(c.value)}
                        aria-label={`Color ${c.name}`}
                        className="w-7 h-7 rounded-full transition-transform"
                        style={{
                          backgroundColor: c.value,
                          transform: color === c.value ? 'scale(1.12)' : undefined,
                          boxShadow:
                            color === c.value
                              ? '0 0 0 2px var(--bg-panel), 0 0 0 4px var(--ink)'
                              : undefined,
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cls-note" className="block text-xs font-medium text-ink-muted">
                    Room / note (optional)
                  </label>
                  <input
                    id="cls-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Room 12, teacher name, exam prep"
                    className="w-full px-4 py-2.5 rounded-xl ui-input text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-6 py-4 border-t ui-line ui-panel">
                {editing ? (
                  <button
                    type="button"
                    onClick={() => {
                      deleteSchoolSession(editing.id);
                      setModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium hover:opacity-80"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-xs font-semibold"
                  >
                    Save Class
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileSessionCard({
  session,
  onEdit,
}: {
  session: SchoolSession;
  onEdit: (s: SchoolSession) => void;
}) {
  const hrs = durationHours(session);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.985 }}
      onClick={() => onEdit(session)}
      className="w-full rounded-[20px] border px-4 py-3.5 flex items-center justify-between gap-3 text-left shadow-sm"
      style={{
        backgroundColor: `color-mix(in srgb, ${session.color} 13%, var(--bg-panel))`,
        borderColor: `color-mix(in srgb, ${session.color} 38%, transparent)`,
      }}
    >
      <div className="min-w-0 flex-1">
        <div
          className="text-sm font-semibold truncate"
          style={{ color: `color-mix(in srgb, ${session.color} 68%, var(--ink))` }}
        >
          {session.subject}
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-ink-muted font-mono tabular-nums">
          <Clock className="w-3 h-3 shrink-0" />
          <span>
            {session.startTime} – {session.endTime}
          </span>
          {session.note && (
            <span className="font-sans text-ink-dim truncate">· {session.note}</span>
          )}
        </div>
      </div>
      <span
        className="font-mono text-xs font-semibold tabular-nums shrink-0 px-2 py-1 rounded-lg"
        style={{
          backgroundColor: `color-mix(in srgb, ${session.color} 18%, transparent)`,
          color: `color-mix(in srgb, ${session.color} 68%, var(--ink))`,
        }}
      >
        {hrs}h
      </span>
    </motion.button>
  );
}
