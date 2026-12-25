import type { Category, Habit, HabitEntry, SchoolSession } from '../types/habit';
import { addDays, formatShortDate, getTrailingDates, getWeekday, WEEKDAY_SHORT } from './dates';
import { getEntry, getHabitProgressRatio, isHabitCompletedOnDate, isHabitScheduledOnDate } from './streaks';
import { ALGERIA_CATEGORY_IDS } from './algeriaPack';

export interface NineDayDayItem {
  dateKey: string;
  weekdayShort: string;
  shortDate: string;
  isToday: boolean;
  isFuture: boolean;
  studyCompleted: number;
  studyTotal: number;
  studyMinutes: number;
  lifestyleCompleted: number;
  lifestyleTotal: number;
  overallRate: number;
  classesCount: number;
}

export interface NineDaySubjectStat {
  habit: Habit;
  completed: number;
  scheduled: number;
  rate: number;
  loggedMinutes: number;
  targetMinutes: number;
}

export interface NineDayRecapData {
  windowStart: string;
  windowEnd: string;
  dates: string[];
  days: NineDayDayItem[];
  overallRate: number;
  prevOverallRate: number;
  delta: number;
  totalStudyMinutes: number;
  prevStudyMinutes: number;
  studyDaysActive: number;
  studyRate: number;
  lifestyleRate: number;
  studyCompleted: number;
  studyScheduled: number;
  lifestyleCompleted: number;
  lifestyleScheduled: number;
  studyHabits: NineDaySubjectStat[];
  lifestyleHabits: NineDaySubjectStat[];
  strongestHabit: NineDaySubjectStat | null;
  needsReviewHabit: NineDaySubjectStat | null;
}

/** Identifies whether a habit belongs to the Study group or Everyday Life group. */
export function classifyHabitGroup(
  habit: Habit,
  categories: Category[]
): 'study' | 'lifestyle' {
  if (habit.categoryId === ALGERIA_CATEGORY_IDS.study) return 'study';
  const cat = categories.find((c) => c.id === habit.categoryId);
  if (!cat) return 'lifestyle';
  const lower = cat.name.toLowerCase();
  if (
    lower.includes('study') ||
    lower.includes('school') ||
    lower.includes('learning') ||
    lower.includes('deep work') ||
    lower.includes('bac') ||
    lower.includes('exam')
  ) {
    return 'study';
  }
  return 'lifestyle';
}

function getDurationMinutes(habit: Habit, entry?: HabitEntry): number {
  if (!entry || entry.value <= 0) return 0;
  if (habit.type === 'duration') return Math.round(entry.value);
  return 0;
}

/**
 * Computes a complete 9-day rolling study & lifestyle recap ending at `endDateKey`.
 * Compares cleanly against the immediately preceding 9-day cycle.
 */
export function getNineDayRecap(
  habits: Habit[],
  categories: Category[],
  records: Record<string, Record<string, HabitEntry>>,
  schedule: SchoolSession[],
  endDateKey: string,
  todayKey: string
): NineDayRecapData {
  const dates = getTrailingDates(endDateKey, 9);
  const prevEnd = addDays(dates[0], -1);
  const prevDates = getTrailingDates(prevEnd, 9);
  const activeHabits = habits.filter((h) => !h.archived);

  const studyList = activeHabits.filter((h) => classifyHabitGroup(h, categories) === 'study');
  const lifeList = activeHabits.filter((h) => classifyHabitGroup(h, categories) === 'lifestyle');

  let studyCompleted = 0;
  let studyScheduled = 0;
  let lifestyleCompleted = 0;
  let lifestyleScheduled = 0;
  let totalStudyMinutes = 0;
  let studyDaysActive = 0;

  const days: NineDayDayItem[] = dates.map((dk) => {
    const isFuture = dk > todayKey;
    const dow = getWeekday(dk);
    const classesCount = schedule.filter((s) => s.dayOfWeek === dow).length;

    let dayStudyDone = 0;
    let dayStudyDue = 0;
    let dayStudyMin = 0;
    for (const h of studyList) {
      const entry = getEntry(records, h.id, dk);
      dayStudyMin += getDurationMinutes(h, entry);
      if (isFuture) continue;
      if (isHabitScheduledOnDate(h, dk) && h.schedule.type !== 'weekly') {
        dayStudyDue += 1;
        if (isHabitCompletedOnDate(h, records, dk)) dayStudyDone += 1;
      } else if (isHabitCompletedOnDate(h, records, dk)) {
        dayStudyDue += 1;
        dayStudyDone += 1;
      }
    }

    let dayLifeDone = 0;
    let dayLifeDue = 0;
    for (const h of lifeList) {
      if (isFuture) continue;
      if (isHabitScheduledOnDate(h, dk) && h.schedule.type !== 'weekly') {
        dayLifeDue += 1;
        if (isHabitCompletedOnDate(h, records, dk)) dayLifeDone += 1;
      } else if (isHabitCompletedOnDate(h, records, dk)) {
        dayLifeDue += 1;
        dayLifeDone += 1;
      }
    }

    if (!isFuture) {
      studyCompleted += dayStudyDone;
      studyScheduled += dayStudyDue;
      lifestyleCompleted += dayLifeDone;
      lifestyleScheduled += dayLifeDue;
      totalStudyMinutes += dayStudyMin;
      if (dayStudyDone > 0 || dayStudyMin > 0) studyDaysActive += 1;
    }

    const totalDue = dayStudyDue + dayLifeDue;
    const totalDone = dayStudyDone + dayLifeDone;

    return {
      dateKey: dk,
      weekdayShort: WEEKDAY_SHORT[dow],
      shortDate: formatShortDate(dk),
      isToday: dk === todayKey,
      isFuture,
      studyCompleted: dayStudyDone,
      studyTotal: dayStudyDue,
      studyMinutes: dayStudyMin,
      lifestyleCompleted: dayLifeDone,
      lifestyleTotal: dayLifeDue,
      overallRate: totalDue === 0 ? 0 : Math.round((totalDone / totalDue) * 100),
      classesCount,
    };
  });

  // Preceding 9-day cycle comparison
  let prevDone = 0;
  let prevDue = 0;
  let prevStudyMinutes = 0;
  for (const dk of prevDates) {
    for (const h of activeHabits) {
      const entry = getEntry(records, h.id, dk);
      if (classifyHabitGroup(h, categories) === 'study') {
        prevStudyMinutes += getDurationMinutes(h, entry);
      }
      if (isHabitScheduledOnDate(h, dk) && h.schedule.type !== 'weekly') {
        prevDue += 1;
        if (isHabitCompletedOnDate(h, records, dk)) prevDone += 1;
      }
    }
  }

  const totalDue = studyScheduled + lifestyleScheduled;
  const totalDone = studyCompleted + lifestyleCompleted;
  const overallRate = totalDue === 0 ? 0 : Math.round((totalDone / totalDue) * 100);
  const prevOverallRate = prevDue === 0 ? 0 : Math.round((prevDone / prevDue) * 100);

  const buildStats = (list: Habit[]): NineDaySubjectStat[] =>
    list.map((habit) => {
      let completed = 0;
      let scheduled = 0;
      let loggedMinutes = 0;
      let targetMinutes = 0;

      for (const dk of dates) {
        if (dk > todayKey) continue;
        const entry = getEntry(records, habit.id, dk);
        loggedMinutes += getDurationMinutes(habit, entry);
        if (isHabitScheduledOnDate(habit, dk) && habit.schedule.type !== 'weekly') {
          scheduled += 1;
          if (habit.type === 'duration') targetMinutes += habit.target;
          if (isHabitCompletedOnDate(habit, records, dk)) completed += 1;
        } else if (isHabitCompletedOnDate(habit, records, dk)) {
          scheduled += 1;
          completed += 1;
        }
      }

      const ratioSum = dates
        .filter((dk) => dk <= todayKey && isHabitScheduledOnDate(habit, dk))
        .reduce((acc, dk) => acc + getHabitProgressRatio(habit, getEntry(records, habit.id, dk)), 0);

      const rate =
        scheduled === 0
          ? 0
          : Math.min(100, Math.round((Math.max(completed, ratioSum) / scheduled) * 100));

      return {
        habit,
        completed,
        scheduled,
        rate,
        loggedMinutes,
        targetMinutes,
      };
    });

  const studyHabits = buildStats(studyList).sort((a, b) => b.rate - a.rate);
  const lifestyleHabits = buildStats(lifeList).sort((a, b) => b.rate - a.rate);

  const eligibleStudy = studyHabits.filter((s) => s.scheduled > 0);
  const strongestHabit = eligibleStudy.length > 0 ? eligibleStudy[0] : null;
  const needsReviewHabit =
    eligibleStudy.length >= 2 && eligibleStudy[eligibleStudy.length - 1].rate < 100
      ? eligibleStudy[eligibleStudy.length - 1]
      : null;

  return {
    windowStart: dates[0],
    windowEnd: dates[dates.length - 1],
    dates,
    days,
    overallRate,
    prevOverallRate,
    delta: prevDue === 0 ? 0 : overallRate - prevOverallRate,
    totalStudyMinutes,
    prevStudyMinutes,
    studyDaysActive,
    studyRate: studyScheduled === 0 ? 0 : Math.round((studyCompleted / studyScheduled) * 100),
    lifestyleRate:
      lifestyleScheduled === 0 ? 0 : Math.round((lifestyleCompleted / lifestyleScheduled) * 100),
    studyCompleted,
    studyScheduled,
    lifestyleCompleted,
    lifestyleScheduled,
    studyHabits,
    lifestyleHabits,
    strongestHabit,
    needsReviewHabit,
  };
}
