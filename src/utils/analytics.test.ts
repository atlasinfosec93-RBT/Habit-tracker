import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, diffDays, formatDateKey, getMonthCalendarGrid, getWeekDates } from './dates';
import {
  calculateBestStreak,
  calculateCurrentStreak,
  getWeeklyQuotaProgress,
  isHabitScheduledOnDate,
} from './streaks';
import {
  calculateOverallStreaks,
  generateInsights,
  getDailySummary,
  getWeeklyComparison,
} from './analytics';
import { safeParseWorkspace, serializeWorkspace, createEmptyWorkspace } from './storage';
import { buildDemoWorkspace } from './demoData';
import type { Habit, HabitEntry } from '../types/habit';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Test Habit',
    categoryId: 'cat-health',
    icon: 'target',
    color: '#10B981',
    type: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
    archived: false,
    paused: false,
    pausedRanges: [],
    order: 0,
    createdAt: '2026-11-01',
    ...overrides,
  };
}

function makeDone(date: string, value = 1): HabitEntry {
  return { date, value, completed: true, updatedAt: 1000 };
}

test('local date math avoids DST and UTC drift', () => {
  const dt = new Date(2026, 11, 25, 0, 15, 0);
  assert.equal(formatDateKey(dt), '2026-12-25');
  assert.equal(addDays('2026-12-25', 7), '2027-01-01');
  assert.equal(diffDays('2026-12-25', '2027-01-01'), 7);
  const week = getWeekDates('2026-12-25', 1); // Friday -> Monday Dec 21..Sun Dec 27
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-21');
  assert.equal(week[6], '2026-12-27');
  const grid = getMonthCalendarGrid(2026, 11, 1);
  assert.equal(grid.length % 7, 0);
  assert.equal(grid.filter((c) => c.inCurrentMonth).length, 31);
});

test('daily streak continues through today if not yet logged, and skips paused ranges', () => {
  const habit = makeHabit({
    paused: false,
    pausedRanges: [{ from: '2026-12-22', to: '2026-12-23' }],
  });
  const records: Record<string, Record<string, HabitEntry>> = {
    h1: {
      '2026-12-20': makeDone('2026-12-20'),
      '2026-12-21': makeDone('2026-12-21'),
      // Dec 22-23 paused
      '2026-12-24': makeDone('2026-12-24'),
    },
  };
  // On Dec 25 (today not completed yet), streak counts Dec 24 + 21 + 20 = 3
  assert.equal(calculateCurrentStreak(habit, records, '2026-12-25', 1), 3);
  assert.equal(calculateBestStreak(habit, records, '2026-12-25', 1), 3);

  // Completing Dec 25 bumps streak to 4
  records.h1['2026-12-25'] = makeDone('2026-12-25');
  assert.equal(calculateCurrentStreak(habit, records, '2026-12-25', 1), 4);
});

test('custom weekday schedule skips unscheduled days without breaking streak', () => {
  // Mon, Wed, Fri only
  const habit = makeHabit({
    schedule: { type: 'custom', daysOfWeek: [1, 3, 5] },
  });
  assert.equal(isHabitScheduledOnDate(habit, '2026-12-21'), true); // Mon
  assert.equal(isHabitScheduledOnDate(habit, '2026-12-22'), false); // Tue
  const records = {
    h1: {
      '2026-12-21': makeDone('2026-12-21'), // Mon
      '2026-12-23': makeDone('2026-12-23'), // Wed
      '2026-12-25': makeDone('2026-12-25'), // Fri
    },
  };
  assert.equal(calculateCurrentStreak(habit, records, '2026-12-25', 1), 3);
});

test('weekly quota habit tracks consecutive target-met weeks', () => {
  const habit = makeHabit({
    schedule: { type: 'weekly', weeklyTarget: 2 },
    createdAt: '2026-12-01',
  });
  const records = {
    h1: {
      // Week of Dec 7
      '2026-12-08': makeDone('2026-12-08'),
      '2026-12-10': makeDone('2026-12-10'),
      // Week of Dec 14
      '2026-12-15': makeDone('2026-12-15'),
      '2026-12-18': makeDone('2026-12-18'),
      // Current week Dec 21 (1 of 2 done so far)
      '2026-12-22': makeDone('2026-12-22'),
    },
  };
  assert.deepEqual(getWeeklyQuotaProgress(habit, records, '2026-12-25', 1), {
    completed: 1,
    target: 2,
    met: false,
  });
  assert.equal(calculateCurrentStreak(habit, records, '2026-12-25', 1), 2);
  assert.equal(calculateBestStreak(habit, records, '2026-12-25', 1), 2);
});

test('daily summary separates daily due habits from weekly quota bonus completions', () => {
  const hDaily = makeHabit({ id: 'd1', schedule: { type: 'daily' } });
  const hWeekly = makeHabit({ id: 'w1', schedule: { type: 'weekly', weeklyTarget: 3 } });
  const records = {
    d1: { '2026-12-25': makeDone('2026-12-25') },
    w1: { '2026-12-25': makeDone('2026-12-25') },
  };
  const summary = getDailySummary([hDaily, hWeekly], records, '2026-12-25');
  assert.equal(summary.totalDue, 1);
  assert.equal(summary.completed, 1);
  assert.equal(summary.bonusCompleted, 1);
  assert.equal(summary.percentage, 100);
});

test('insights engine suppresses unsupported insights on sparse data', () => {
  const empty = createEmptyWorkspace();
  assert.equal(generateInsights(empty.habits, empty.categories, empty.records, '2026-12-25').length, 0);

  const h = makeHabit({ createdAt: '2026-12-24' });
  const sparseInsights = generateInsights([h], empty.categories, { h1: { '2026-12-24': makeDone('2026-12-24') } }, '2026-12-25');
  assert.equal(sparseInsights.length, 0);
});

test('demo workspace generates valid insights, comparisons, and streaks', () => {
  const demo = buildDemoWorkspace('2026-12-25');
  assert.ok(demo.habits.length >= 8);
  const insights = generateInsights(demo.habits, demo.categories, demo.records, '2026-12-25', 1);
  assert.ok(insights.length >= 2);
  const weekly = getWeeklyComparison(demo.habits, demo.records, '2026-12-25', 1);
  assert.equal(weekly.days.length, 7);
  const overall = calculateOverallStreaks(demo.habits, demo.records, '2026-12-25', 50);
  assert.ok(overall.best >= overall.current);
});

test('storage validator rejects corrupt JSON and sanitizes valid exports', () => {
  const bad = safeParseWorkspace('{not valid json');
  assert.equal(bad.ok, false);

  const missing = safeParseWorkspace(JSON.stringify({ hello: 'world' }));
  assert.equal(missing.ok, false);

  const demo = buildDemoWorkspace('2026-12-25');
  const roundTrip = safeParseWorkspace(serializeWorkspace(demo));
  assert.equal(roundTrip.ok, true);
  assert.equal(roundTrip.data?.habits.length, demo.habits.length);
});

import { DEFAULT_ALGERIA_SCHEDULE, ALGERIA_CATEGORY_IDS, ALGERIA_STUDY_TEMPLATES, ALGERIA_LIFESTYLE_TEMPLATES } from './algeriaPack';
import { getNineDayRecap } from './recap';

test('Algerian handwritten school timetable covers 33 weekly hours Sun-Thu with Tuesday afternoon free', () => {
  const totalHours = DEFAULT_ALGERIA_SCHEDULE.reduce((sum, s) => {
    const [sh] = s.startTime.split(':').map(Number);
    const [eh] = s.endTime.split(':').map(Number);
    return sum + (eh - sh);
  }, 0);
  assert.equal(totalHours, 33);

  // Tuesday (dayOfWeek = 2) should end at 12:00 (free afternoon)
  const tueSessions = DEFAULT_ALGERIA_SCHEDULE.filter((s) => s.dayOfWeek === 2);
  assert.ok(tueSessions.length > 0);
  assert.ok(tueSessions.every((s) => s.endTime <= '12:00'));

  // Friday (5) and Saturday (6) should have no classes
  assert.equal(DEFAULT_ALGERIA_SCHEDULE.filter((s) => s.dayOfWeek === 5 || s.dayOfWeek === 6).length, 0);
  assert.ok(ALGERIA_STUDY_TEMPLATES.length >= 10);
  assert.ok(ALGERIA_LIFESTYLE_TEMPLATES.length >= 8);
});

test('9-day rolling recap separates study minutes from lifestyle rate accurately', () => {
  const studyHabit = makeHabit({
    id: 's1',
    name: 'Review Arabe',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    type: 'duration',
    target: 45,
    unit: 'min',
    createdAt: '2026-12-01',
  });
  const lifeHabit = makeHabit({
    id: 'l1',
    name: 'Drink Water',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    type: 'boolean',
    target: 1,
    createdAt: '2026-12-01',
  });
  const records: Record<string, Record<string, HabitEntry>> = {
    s1: {
      '2026-12-23': makeDone('2026-12-23', 45),
      '2026-12-24': makeDone('2026-12-24', 45),
      '2026-12-25': makeDone('2026-12-25', 45),
    },
    l1: {
      '2026-12-25': makeDone('2026-12-25', 1),
    },
  };
  const cats = [
    { id: ALGERIA_CATEGORY_IDS.study, name: 'Study (School)', color: '#3B82F6', icon: 'book', order: 0 },
    { id: ALGERIA_CATEGORY_IDS.lifestyle, name: 'Everyday Life', color: '#10B981', icon: 'sun', order: 1 },
  ];
  const recap = getNineDayRecap([studyHabit, lifeHabit], cats, records, DEFAULT_ALGERIA_SCHEDULE, '2026-12-25', '2026-12-25');
  assert.equal(recap.days.length, 9);
  assert.equal(recap.totalStudyMinutes, 135);
  assert.equal(recap.studyDaysActive, 3);
  assert.equal(recap.studyCompleted, 3);
  assert.equal(recap.studyScheduled, 9);
  assert.equal(recap.lifestyleCompleted, 1);
  assert.equal(recap.lifestyleScheduled, 9);
});

