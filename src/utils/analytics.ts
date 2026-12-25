import { Category, Habit, HabitEntry, TrendGranularity } from '../types/habit';
import {
  addDays,
  formatShortDate,
  getMonthDates,
  getTrailingDates,
  getWeekDates,
  getWeekday,
  MONTH_SHORT,
  parseDateKey,
  WEEKDAY_LONG,
  WEEKDAY_SHORT,
} from './dates';
import {
  calculateBestStreak,
  calculateCurrentStreak,
  getEntry,
  getHabitProgressRatio,
  isHabitCompletedOnDate,
  isHabitDueForDailyRate,
  isHabitPausedOnDate,
  isHabitScheduledOnDate,
} from './streaks';

export interface DailySummary {
  dateKey: string;
  completed: number;
  totalDue: number;
  percentage: number;
  /** Completed habits including optional weekly-quota habits logged on this date */
  bonusCompleted: number;
  scheduledHabitIds: string[];
  completedHabitIds: string[];
  missedHabitIds: string[];
}

export function getDailySummary(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  dateKey: string
): DailySummary {
  const scheduledHabitIds: string[] = [];
  const completedHabitIds: string[] = [];
  const missedHabitIds: string[] = [];
  let bonusCompleted = 0;

  for (const habit of habits) {
    if (habit.archived) continue;
    const isCompleted = isHabitCompletedOnDate(habit, records, dateKey);

    if (isHabitDueForDailyRate(habit, dateKey)) {
      scheduledHabitIds.push(habit.id);
      if (isCompleted) {
        completedHabitIds.push(habit.id);
      } else {
        missedHabitIds.push(habit.id);
      }
    } else if (
      habit.schedule.type === 'weekly' &&
      !isHabitPausedOnDate(habit, dateKey) &&
      dateKey >= habit.createdAt &&
      isCompleted
    ) {
      bonusCompleted += 1;
      completedHabitIds.push(habit.id);
    }
  }

  const totalDue = scheduledHabitIds.length;
  const completed = scheduledHabitIds.filter((id) => completedHabitIds.includes(id)).length;
  const percentage = totalDue === 0 ? (bonusCompleted > 0 ? 100 : 0) : Math.round((completed / totalDue) * 100);

  return {
    dateKey,
    completed,
    totalDue,
    percentage,
    bonusCompleted,
    scheduledHabitIds,
    completedHabitIds,
    missedHabitIds,
  };
}

export interface PeriodStats {
  completed: number;
  scheduled: number;
  rate: number;
}

export function getPeriodCompletionRate(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  dateKeys: string[],
  todayKey: string
): PeriodStats {
  let completed = 0;
  let scheduled = 0;

  for (const dk of dateKeys) {
    if (dk > todayKey) continue;
    for (const habit of habits) {
      if (!isHabitDueForDailyRate(habit, dk)) continue;
      scheduled += 1;
      if (isHabitCompletedOnDate(habit, records, dk)) {
        completed += 1;
      }
    }
  }

  const rate = scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100);
  return { completed, scheduled, rate };
}

export interface WeeklyComparisonDay {
  dateKey: string;
  label: string;
  shortDate: string;
  currentRate: number;
  previousRate: number;
  completed: number;
  total: number;
  prevCompleted: number;
  prevTotal: number;
  isToday: boolean;
  isFuture: boolean;
}

export function getWeeklyComparison(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  weekStartsOn: 0 | 1 = 1
): {
  days: WeeklyComparisonDay[];
  currentWeekRate: number;
  previousWeekRate: number;
  delta: number;
} {
  const currentDates = getWeekDates(todayKey, weekStartsOn);
  const previousDates = currentDates.map((d) => addDays(d, -7));

  const days: WeeklyComparisonDay[] = currentDates.map((dk, idx) => {
    const prevDk = previousDates[idx];
    const curr = getDailySummary(habits, records, dk);
    const prev = getDailySummary(habits, records, prevDk);
    const dow = getWeekday(dk);
    return {
      dateKey: dk,
      label: WEEKDAY_SHORT[dow],
      shortDate: formatShortDate(dk),
      currentRate: dk > todayKey ? 0 : curr.percentage,
      previousRate: prev.percentage,
      completed: curr.completed,
      total: curr.totalDue,
      prevCompleted: prev.completed,
      prevTotal: prev.totalDue,
      isToday: dk === todayKey,
      isFuture: dk > todayKey,
    };
  });

  const currStats = getPeriodCompletionRate(habits, records, currentDates, todayKey);
  const prevStats = getPeriodCompletionRate(habits, records, previousDates, todayKey);

  return {
    days,
    currentWeekRate: currStats.rate,
    previousWeekRate: prevStats.rate,
    delta: currStats.rate - prevStats.rate,
  };
}

export interface HeatmapCell {
  dateKey: string;
  label: string;
  rate: number;
  completed: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
}

export function getRateLevel(rate: number, total: number): 0 | 1 | 2 | 3 | 4 {
  if (total === 0 || rate <= 0) return 0;
  if (rate < 35) return 1;
  if (rate < 65) return 2;
  if (rate < 90) return 3;
  return 4;
}

export function getHeatmapData(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  daysCount: number
): HeatmapCell[] {
  const dates = getTrailingDates(todayKey, daysCount);
  return dates.map((dk) => {
    const summary = getDailySummary(habits, records, dk);
    return {
      dateKey: dk,
      label: formatShortDate(dk),
      rate: summary.percentage,
      completed: summary.completed,
      total: summary.totalDue,
      level: getRateLevel(summary.percentage, summary.totalDue),
      isToday: dk === todayKey,
      isFuture: dk > todayKey,
    };
  });
}

export interface TrendPoint {
  key: string;
  label: string;
  sublabel: string;
  rate: number;
  completed: number;
  total: number;
}

export function getTrendSeries(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  granularity: TrendGranularity,
  weekStartsOn: 0 | 1 = 1
): TrendPoint[] {
  if (granularity === 'daily') {
    const dates = getTrailingDates(todayKey, 14);
    return dates.map((dk) => {
      const s = getDailySummary(habits, records, dk);
      const dow = WEEKDAY_SHORT[getWeekday(dk)];
      return {
        key: dk,
        label: formatShortDate(dk),
        sublabel: `${dow} · ${s.completed}/${s.totalDue}`,
        rate: s.percentage,
        completed: s.completed,
        total: s.totalDue,
      };
    });
  }

  if (granularity === 'weekly') {
    const thisWeekDates = getWeekDates(todayKey, weekStartsOn);
    const points: TrendPoint[] = [];
    for (let w = 11; w >= 0; w--) {
      const dates = thisWeekDates.map((d) => addDays(d, -7 * w));
      const stats = getPeriodCompletionRate(habits, records, dates, todayKey);
      points.push({
        key: dates[0],
        label: formatShortDate(dates[0]),
        sublabel: `Week of ${formatShortDate(dates[0])} · ${stats.completed}/${stats.scheduled}`,
        rate: stats.rate,
        completed: stats.completed,
        total: stats.scheduled,
      });
    }
    return points;
  }

  if (granularity === 'monthly') {
    const now = parseDateKey(todayKey);
    const points: TrendPoint[] = [];
    for (let m = 5; m >= 0; m--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - m, 1, 12, 0, 0, 0);
      const dates = getMonthDates(dt.getFullYear(), dt.getMonth());
      const stats = getPeriodCompletionRate(habits, records, dates, todayKey);
      points.push({
        key: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`,
        label: MONTH_SHORT[dt.getMonth()],
        sublabel: `${MONTH_SHORT[dt.getMonth()]} ${dt.getFullYear()} · ${stats.completed}/${stats.scheduled}`,
        rate: stats.rate,
        completed: stats.completed,
        total: stats.scheduled,
      });
    }
    return points;
  }

  // Yearly: 12 trailing months
  const now = parseDateKey(todayKey);
  const points: TrendPoint[] = [];
  for (let m = 11; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1, 12, 0, 0, 0);
    const dates = getMonthDates(dt.getFullYear(), dt.getMonth());
    const stats = getPeriodCompletionRate(habits, records, dates, todayKey);
    points.push({
      key: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`,
      label: MONTH_SHORT[dt.getMonth()],
      sublabel: `${MONTH_SHORT[dt.getMonth()]} ${dt.getFullYear()} · ${stats.completed}/${stats.scheduled}`,
      rate: stats.rate,
      completed: stats.completed,
      total: stats.scheduled,
    });
  }
  return points;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  habitCount: number;
  completed: number;
  scheduled: number;
  rate: number;
  sharePercent: number;
}

export function getCategoryBreakdown(
  habits: Habit[],
  categories: Category[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  daysCount: number = 30
): CategoryBreakdownItem[] {
  const dates = getTrailingDates(todayKey, daysCount);
  const activeHabits = habits.filter((h) => !h.archived);

  const items = categories
    .map((cat) => {
      const catHabits = activeHabits.filter((h) => h.categoryId === cat.id);
      let completed = 0;
      let scheduled = 0;
      for (const dk of dates) {
        for (const h of catHabits) {
          if (h.schedule.type === 'weekly') {
            if (isHabitCompletedOnDate(h, records, dk)) {
              completed += 1;
              scheduled += 1;
            }
            continue;
          }
          if (!isHabitScheduledOnDate(h, dk)) continue;
          scheduled += 1;
          if (isHabitCompletedOnDate(h, records, dk)) completed += 1;
        }
      }
      return {
        categoryId: cat.id,
        name: cat.name,
        color: cat.color,
        habitCount: catHabits.length,
        completed,
        scheduled,
        rate: scheduled === 0 ? 0 : Math.round((completed / scheduled) * 100),
        sharePercent: 0,
      };
    })
    .filter((i) => i.habitCount > 0 || i.completed > 0);

  const totalCompleted = items.reduce((acc, i) => acc + i.completed, 0);
  return items
    .map((i) => ({
      ...i,
      sharePercent: totalCompleted === 0 ? 0 : Math.round((i.completed / totalCompleted) * 100),
    }))
    .sort((a, b) => b.rate - a.rate);
}

export interface HabitConsistencyStat {
  habit: Habit;
  completed: number;
  scheduled: number;
  missed: number;
  rate: number;
  prevRate: number;
  delta: number;
  currentStreak: number;
  bestStreak: number;
  avgProgressRatio: number;
}

export function getHabitConsistencyStats(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  daysCount: number = 30,
  weekStartsOn: 0 | 1 = 1
): HabitConsistencyStat[] {
  const active = habits.filter((h) => !h.archived);
  const currentDates = getTrailingDates(todayKey, daysCount);
  const prevEnd = addDays(currentDates[0], -1);
  const prevDates = getTrailingDates(prevEnd, daysCount);

  return active.map((habit) => {
    let completed = 0;
    let scheduled = 0;
    let ratioSum = 0;

    if (habit.schedule.type === 'weekly') {
      const weeks = Math.max(1, Math.round(daysCount / 7));
      const targetPerWeek = Math.max(1, habit.schedule.weeklyTarget ?? 3);
      for (const dk of currentDates) {
        if (dk < habit.createdAt || isHabitPausedOnDate(habit, dk)) continue;
        if (isHabitCompletedOnDate(habit, records, dk)) {
          completed += 1;
          ratioSum += 1;
        }
      }
      scheduled = Math.min(weeks * targetPerWeek, Math.max(completed, Math.ceil((currentDates.filter((d) => d >= habit.createdAt && !isHabitPausedOnDate(habit, d)).length / 7) * targetPerWeek)));
    } else {
      for (const dk of currentDates) {
        if (!isHabitScheduledOnDate(habit, dk)) continue;
        scheduled += 1;
        const entry = getEntry(records, habit.id, dk);
        ratioSum += getHabitProgressRatio(habit, entry);
        if (isHabitCompletedOnDate(habit, records, dk)) completed += 1;
      }
    }

    let prevCompleted = 0;
    let prevScheduled = 0;
    if (habit.schedule.type === 'weekly') {
      const weeks = Math.max(1, Math.round(daysCount / 7));
      const targetPerWeek = Math.max(1, habit.schedule.weeklyTarget ?? 3);
      for (const dk of prevDates) {
        if (dk < habit.createdAt || isHabitPausedOnDate(habit, dk)) continue;
        if (isHabitCompletedOnDate(habit, records, dk)) prevCompleted += 1;
      }
      prevScheduled = Math.min(weeks * targetPerWeek, Math.max(prevCompleted, Math.ceil((prevDates.filter((d) => d >= habit.createdAt && !isHabitPausedOnDate(habit, d)).length / 7) * targetPerWeek)));
    } else {
      for (const dk of prevDates) {
        if (!isHabitScheduledOnDate(habit, dk)) continue;
        prevScheduled += 1;
        if (isHabitCompletedOnDate(habit, records, dk)) prevCompleted += 1;
      }
    }

    const rate = scheduled === 0 ? 0 : Math.min(100, Math.round((completed / scheduled) * 100));
    const prevRate = prevScheduled === 0 ? 0 : Math.min(100, Math.round((prevCompleted / prevScheduled) * 100));

    return {
      habit,
      completed,
      scheduled,
      missed: Math.max(0, scheduled - completed),
      rate,
      prevRate,
      delta: prevScheduled === 0 ? 0 : rate - prevRate,
      currentStreak: calculateCurrentStreak(habit, records, todayKey, weekStartsOn),
      bestStreak: calculateBestStreak(habit, records, todayKey, weekStartsOn),
      avgProgressRatio: scheduled === 0 ? 0 : ratioSum / scheduled,
    };
  });
}

export interface WeekdayStat {
  dayIndex: number;
  label: string;
  longLabel: string;
  completed: number;
  scheduled: number;
  rate: number;
}

export function getWeekdayPerformance(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  daysCount: number = 56
): WeekdayStat[] {
  const buckets = Array.from({ length: 7 }, (_, i) => ({
    dayIndex: i,
    label: WEEKDAY_SHORT[i],
    longLabel: WEEKDAY_LONG[i],
    completed: 0,
    scheduled: 0,
    rate: 0,
  }));

  const dates = getTrailingDates(todayKey, daysCount);
  for (const dk of dates) {
    const dow = getWeekday(dk);
    for (const h of habits) {
      if (!isHabitDueForDailyRate(h, dk)) continue;
      buckets[dow].scheduled += 1;
      if (isHabitCompletedOnDate(h, records, dk)) {
        buckets[dow].completed += 1;
      }
    }
  }

  for (const b of buckets) {
    b.rate = b.scheduled === 0 ? 0 : Math.round((b.completed / b.scheduled) * 100);
  }
  return buckets;
}

export interface DataInsight {
  id: string;
  title: string;
  detail: string;
  metric?: string;
  tone: 'emerald' | 'blue' | 'amber' | 'neutral';
}

/**
 * Generates strictly evidence-backed observations from actual habit data.
 * Never invents numbers or displays observations without sufficient history.
 */
export function generateInsights(
  habits: Habit[],
  categories: Category[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  weekStartsOn: 0 | 1 = 1
): DataInsight[] {
  const insights: DataInsight[] = [];
  const active = habits.filter((h) => !h.archived);
  if (active.length === 0) return insights;

  // 1. Best-performing day of the week (require >= 20 scheduled instances total)
  const weekdays = getWeekdayPerformance(active, records, todayKey, 56);
  const eligibleDays = weekdays.filter((d) => d.scheduled >= 4);
  const totalScheduled56 = weekdays.reduce((a, d) => a + d.scheduled, 0);
  if (eligibleDays.length >= 4 && totalScheduled56 >= 20) {
    const sorted = [...eligibleDays].sort((a, b) => b.rate - a.rate);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    if (best.rate - worst.rate >= 8) {
      insights.push({
        id: 'best-weekday',
        title: `You complete the most habits on ${best.longLabel}s.`,
        detail: `${best.completed} of ${best.scheduled} scheduled habits finished (${best.rate}% vs. ${worst.rate}% on ${worst.longLabel}s).`,
        metric: `${best.rate}%`,
        tone: 'blue',
      });
    }
  }

  // 2. Strongest / weakest week-over-week habit shift (require >= 5 scheduled in both 7-day windows)
  const stats7 = getHabitConsistencyStats(active, records, todayKey, 7, weekStartsOn);
  const shiftCandidates = stats7
    .filter((s) => s.habit.schedule.type !== 'weekly' && s.scheduled >= 4)
    .map((s) => {
      const prevDates = getTrailingDates(addDays(todayKey, -7), 7);
      let prevSched = 0;
      for (const d of prevDates) {
        if (isHabitScheduledOnDate(s.habit, d)) prevSched += 1;
      }
      return { ...s, prevSched };
    })
    .filter((s) => s.prevSched >= 4 && Math.abs(s.delta) >= 12)
    .sort((a, b) => b.delta - a.delta);

  if (shiftCandidates.length > 0 && shiftCandidates[0].delta > 0) {
    const top = shiftCandidates[0];
    insights.push({
      id: 'habit-improvement',
      title: `${top.habit.name} is ${top.delta}% more consistent than last week.`,
      detail: `Completed ${top.completed} of ${top.scheduled} scheduled days over the past 7 days (${top.rate}% vs. ${top.prevRate}%).`,
      metric: `+${top.delta}%`,
      tone: 'emerald',
    });
  }

  const dropCandidate = [...shiftCandidates].reverse()[0];
  if (dropCandidate && dropCandidate.delta <= -15) {
    insights.push({
      id: 'habit-drop',
      title: `${dropCandidate.habit.name} slipped ${Math.abs(dropCandidate.delta)}% this week.`,
      detail: `Finished ${dropCandidate.completed} of ${dropCandidate.scheduled} scheduled days (${dropCandidate.rate}% vs. ${dropCandidate.prevRate}% prior week).`,
      metric: `${dropCandidate.delta}%`,
      tone: 'amber',
    });
  }

  // 3. Strongest category (require >= 2 categories with >= 10 scheduled instances over 30 days)
  const catBreakdown = getCategoryBreakdown(active, categories, records, todayKey, 30).filter(
    (c) => c.scheduled >= 10
  );
  if (catBreakdown.length >= 2) {
    const bestCat = catBreakdown[0];
    insights.push({
      id: 'best-category',
      title: `${bestCat.name} is your strongest category.`,
      detail: `${bestCat.completed} of ${bestCat.scheduled} scheduled completions across ${bestCat.habitCount} ${bestCat.habitCount === 1 ? 'habit' : 'habits'} in the last 30 days.`,
      metric: `${bestCat.rate}%`,
      tone: 'emerald',
    });
  }

  // 4. Overall week-over-week momentum
  const weekly = getWeeklyComparison(active, records, todayKey, weekStartsOn);
  const currScheduled = weekly.days.reduce((a, d) => a + (d.isFuture ? 0 : d.total), 0);
  const prevScheduled = weekly.days.reduce((a, d) => a + d.prevTotal, 0);
  if (currScheduled >= 5 && prevScheduled >= 5 && Math.abs(weekly.delta) >= 5) {
    insights.push({
      id: 'weekly-momentum',
      title:
        weekly.delta > 0
          ? `This week is tracking ${weekly.delta}% ahead of last week.`
          : `This week is tracking ${Math.abs(weekly.delta)}% behind last week.`,
      detail: `${weekly.currentWeekRate}% completion rate so far this week compared to ${weekly.previousWeekRate}% last week.`,
      metric: `${weekly.delta > 0 ? '+' : ''}${weekly.delta}%`,
      tone: weekly.delta > 0 ? 'emerald' : 'amber',
    });
  }

  // 5. Longest active streak highlight
  const streakLeaders = stats7
    .filter((s) => s.currentStreak >= 5)
    .sort((a, b) => b.currentStreak - a.currentStreak);
  if (streakLeaders.length > 0) {
    const leader = streakLeaders[0];
    const unit = leader.habit.schedule.type === 'weekly' ? 'week' : 'day';
    insights.push({
      id: 'streak-leader',
      title: `${leader.habit.name} leads with a ${leader.currentStreak}-${unit} streak.`,
      detail:
        leader.currentStreak >= leader.bestStreak
          ? `This matches or sets your all-time record for this habit.`
          : `Your personal best is ${leader.bestStreak} ${unit}s — ${leader.bestStreak - leader.currentStreak} to go.`,
      metric: `${leader.currentStreak}${unit === 'week' ? 'w' : 'd'}`,
      tone: 'blue',
    });
  }

  return insights.slice(0, 6);
}

/**
 * Overall current daily streak across active workspace (consecutive days with >= 50% completion).
 */
export function calculateOverallStreaks(
  habits: Habit[],
  records: Record<string, Record<string, HabitEntry>>,
  todayKey: string,
  threshold: number = 50
): { current: number; best: number } {
  const active = habits.filter((h) => !h.archived);
  if (active.length === 0) return { current: 0, best: 0 };

  const earliest = active.reduce((min, h) => (h.createdAt < min ? h.createdAt : min), todayKey);
  if (earliest > todayKey) return { current: 0, best: 0 };

  // Current streak
  let current = 0;
  let cursor = todayKey;
  const todaySummary = getDailySummary(active, records, cursor);
  if (todaySummary.totalDue > 0 && todaySummary.percentage < threshold) {
    cursor = addDays(cursor, -1);
  }

  let safety = 0;
  while (cursor >= earliest && safety < 730) {
    safety += 1;
    const s = getDailySummary(active, records, cursor);
    if (s.totalDue === 0) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (s.percentage >= threshold) {
      current += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Best streak over available range (capped at 365 days for snappy rendering)
  const dates = getTrailingDates(todayKey, 365).filter((d) => d >= earliest);
  let best = 0;
  let running = 0;
  for (const d of dates) {
    const s = getDailySummary(active, records, d);
    if (s.totalDue === 0) continue;
    if (s.percentage >= threshold) {
      running += 1;
      if (running > best) best = running;
    } else {
      running = 0;
    }
  }

  return { current, best: Math.max(best, current) };
}

export function getMotivationalMessage(summary: DailySummary, currentStreak: number): string {
  if (summary.totalDue === 0) {
    return summary.bonusCompleted > 0
      ? 'Rest day, and you still checked off a weekly goal.'
      : 'Nothing scheduled today. Take time to recover or add a habit.';
  }
  if (summary.percentage === 100) {
    return currentStreak >= 7
      ? `Every habit complete. Your ${currentStreak}-day consistency streak continues.`
      : 'Every scheduled habit is complete for today.';
  }
  if (summary.percentage >= 75) {
    const remaining = summary.totalDue - summary.completed;
    return `${remaining} ${remaining === 1 ? 'habit' : 'habits'} left to close out a perfect day.`;
  }
  if (summary.percentage >= 40) {
    return 'Solid momentum. Finish one more habit to push past the midpoint.';
  }
  if (summary.completed > 0) {
    return 'You are on the board today. Stack another small win next.';
  }
  return currentStreak > 0
    ? `Keep your ${currentStreak}-day streak alive — start with your easiest habit.`
    : 'A clean slate today. Check off your first habit to build momentum.';
}
