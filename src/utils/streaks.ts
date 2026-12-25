import { Habit, HabitEntry } from '../types/habit';
import { addDays, diffDays, getWeekDates, getWeekday, getWeekStart } from './dates';

/** Checks if a habit was paused on a given local date key. */
export function isHabitPausedOnDate(habit: Habit, dateKey: string): boolean {
  if (habit.pausedRanges && habit.pausedRanges.length > 0) {
    return habit.pausedRanges.some(
      (r) => dateKey >= r.from && (r.to === null || dateKey <= r.to)
    );
  }
  return false;
}

/** Checks whether a habit is scheduled to be tracked on a specific date. */
export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  if (habit.archived) return false;
  if (dateKey < habit.createdAt) return false;
  if (isHabitPausedOnDate(habit, dateKey)) return false;

  if (habit.schedule.type === 'daily') return true;
  if (habit.schedule.type === 'weekly') return true; // Flexible weekly quota can be completed any day
  if (habit.schedule.type === 'custom') {
    const days = habit.schedule.daysOfWeek ?? [];
    if (days.length === 0) return false;
    return days.includes(getWeekday(dateKey));
  }
  return true;
}

/** Checks if a habit is strictly required as part of daily denominator on a date. */
export function isHabitDueForDailyRate(habit: Habit, dateKey: string): boolean {
  if (!isHabitScheduledOnDate(habit, dateKey)) return false;
  // Weekly-quota habits are optional on any single day unless logged
  if (habit.schedule.type === 'weekly') return false;
  return true;
}

export function getEntry(
  records: Record<string, Record<string, HabitEntry>>,
  habitId: string,
  dateKey: string
): HabitEntry | undefined {
  return records[habitId]?.[dateKey];
}

export function getHabitProgressRatio(habit: Habit, entry?: HabitEntry): number {
  if (!entry) return 0;
  if (habit.type === 'boolean') return entry.completed || entry.value >= 1 ? 1 : 0;
  const target = Math.max(1, habit.target);
  if (entry.completed && entry.value >= target) return 1;
  return Math.max(0, Math.min(1, entry.value / target));
}

export function isHabitCompletedOnDate(
  habit: Habit,
  records: Record<string, Record<string, HabitEntry>>,
  dateKey: string
): boolean {
  const entry = getEntry(records, habit.id, dateKey);
  if (!entry) return false;
  if (habit.type === 'boolean') return entry.completed;
  return entry.completed || entry.value >= Math.max(1, habit.target);
}

export function getWeeklyQuotaProgress(
  habit: Habit,
  records: Record<string, Record<string, HabitEntry>>,
  referenceDateKey: string,
  weekStartsOn: 0 | 1 = 1
): { completed: number; target: number; met: boolean } {
  const dates = getWeekDates(referenceDateKey, weekStartsOn);
  const target = Math.max(1, Math.min(7, habit.schedule.weeklyTarget ?? 3));
  let completed = 0;
  for (const d of dates) {
    if (isHabitCompletedOnDate(habit, records, d)) {
      completed += 1;
    }
  }
  return { completed, target, met: completed >= target };
}

/**
 * Computes current streak up to `todayKey`.
 * - Daily & custom weekday habits count consecutive scheduled days completed (skipping unscheduled & paused days).
 *   If today is scheduled and not yet completed, checks starting from yesterday so streaks don't falsely reset mid-day.
 * - Weekly quota habits count consecutive weeks meeting `weeklyTarget` (current in-progress week doesn't break streak).
 */
export function calculateCurrentStreak(
  habit: Habit,
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  weekStartsOn: 0 | 1 = 1
): number {
  if (habit.createdAt > todayKey) return 0;

  if (habit.schedule.type === 'weekly') {
    const target = Math.max(1, Math.min(7, habit.schedule.weeklyTarget ?? 3));
    const currentWeekStart = getWeekStart(todayKey, weekStartsOn);
    const createdWeekStart = getWeekStart(habit.createdAt, weekStartsOn);

    let streak = 0;
    const currentProg = getWeeklyQuotaProgress(habit, records, todayKey, weekStartsOn);
    if (currentProg.met) {
      streak = 1;
    }

    let cursorWeek = addDays(currentWeekStart, -7);
    let safety = 0;
    while (cursorWeek >= createdWeekStart && safety < 260) {
      safety += 1;
      const dates = getWeekDates(cursorWeek, weekStartsOn);
      const allPausedOrPreCreated = dates.every(
        (d) => d < habit.createdAt || isHabitPausedOnDate(habit, d)
      );
      if (allPausedOrPreCreated) {
        cursorWeek = addDays(cursorWeek, -7);
        continue;
      }
      let done = 0;
      for (const d of dates) {
        if (isHabitCompletedOnDate(habit, records, d)) done += 1;
      }
      if (done >= target) {
        streak += 1;
        cursorWeek = addDays(cursorWeek, -7);
      } else {
        break;
      }
    }
    return streak;
  }

  // Daily or custom weekday schedule
  let streak = 0;
  let cursor = todayKey;

  // If today is scheduled & not yet completed, check from yesterday without breaking streak
  if (isHabitScheduledOnDate(habit, cursor) && !isHabitCompletedOnDate(habit, records, cursor)) {
    cursor = addDays(cursor, -1);
  }

  let safety = 0;
  while (cursor >= habit.createdAt && safety < 1500) {
    safety += 1;
    if (isHabitPausedOnDate(habit, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!isHabitScheduledOnDate(habit, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (isHabitCompletedOnDate(habit, records, cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Computes best historical streak from `habit.createdAt` through `todayKey`.
 */
export function calculateBestStreak(
  habit: Habit,
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  weekStartsOn: 0 | 1 = 1
): number {
  if (habit.createdAt > todayKey) return 0;

  if (habit.schedule.type === 'weekly') {
    const target = Math.max(1, Math.min(7, habit.schedule.weeklyTarget ?? 3));
    let cursorWeek = getWeekStart(habit.createdAt, weekStartsOn);
    const endWeek = getWeekStart(todayKey, weekStartsOn);
    let best = 0;
    let running = 0;
    let safety = 0;

    while (cursorWeek <= endWeek && safety < 260) {
      safety += 1;
      const dates = getWeekDates(cursorWeek, weekStartsOn);
      const allPausedOrPreCreated = dates.every(
        (d) => d < habit.createdAt || isHabitPausedOnDate(habit, d)
      );
      if (allPausedOrPreCreated) {
        cursorWeek = addDays(cursorWeek, 7);
        continue;
      }
      let done = 0;
      for (const d of dates) {
        if (isHabitCompletedOnDate(habit, records, d)) done += 1;
      }
      if (done >= target) {
        running += 1;
        if (running > best) best = running;
      } else {
        running = 0;
      }
      cursorWeek = addDays(cursorWeek, 7);
    }
    return best;
  }

  const totalSpan = Math.min(1500, Math.max(0, diffDays(habit.createdAt, todayKey) + 1));
  let best = 0;
  let running = 0;

  for (let i = 0; i < totalSpan; i++) {
    const d = addDays(habit.createdAt, i);
    if (isHabitPausedOnDate(habit, d) || !isHabitScheduledOnDate(habit, d)) {
      continue;
    }
    if (isHabitCompletedOnDate(habit, records, d)) {
      running += 1;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }

  return best;
}

export function formatScheduleLabel(habit: Habit): string {
  if (habit.schedule.type === 'daily') return 'Daily';
  if (habit.schedule.type === 'weekly') {
    const t = habit.schedule.weeklyTarget ?? 3;
    return `${t}× per week`;
  }
  const days = [...(habit.schedule.daysOfWeek ?? [])].sort((a, b) => a - b);
  if (days.length === 7) return 'Daily';
  if (days.length === 5 && days.every((d) => d >= 1 && d <= 5)) return 'Weekdays';
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
  const short = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days.map((d) => short[d]).join(', ');
}
