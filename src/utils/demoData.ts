import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  Habit,
  HabitEntry,
  WORKSPACE_SCHEMA_VERSION,
  WorkspaceData,
} from '../types/habit';
import { addDays, getWeekday } from './dates';
import { isHabitScheduledOnDate } from './streaks';
import { DEFAULT_ALGERIA_SCHEDULE } from './algeriaPack';

/** Deterministic PRNG (Mulberry32) so demo data is stable & repeatable. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates an isolated, realistic 140-day demo workspace ending at `todayKey`.
 * Never written into the real user storage slot.
 */
export function buildDemoWorkspace(todayKey: string): WorkspaceData {
  const startKey = addDays(todayKey, -139);
  const rand = mulberry32(20261225);

  const categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));

  const habits: Habit[] = [
    {
      id: 'demo-water',
      name: 'Morning Hydration',
      notes: 'Drink water before coffee and track glasses through the day.',
      categoryId: 'cat-health',
      icon: 'droplets',
      color: '#3B82F6',
      type: 'quantity',
      target: 8,
      unit: 'glasses',
      schedule: { type: 'daily' },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 0,
      createdAt: startKey,
    },
    {
      id: 'demo-deepwork',
      name: 'Deep Focus Block',
      notes: 'Uninterrupted creative or engineering session with notifications off.',
      categoryId: 'cat-focus',
      icon: 'brain',
      color: '#60A5FA',
      type: 'duration',
      target: 90,
      unit: 'min',
      schedule: { type: 'custom', daysOfWeek: [1, 2, 3, 4, 5] },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 1,
      createdAt: startKey,
    },
    {
      id: 'demo-reading',
      name: 'Read Non-Fiction',
      notes: 'Physical book or e-ink reader before bed.',
      categoryId: 'cat-learning',
      icon: 'book',
      color: '#F59E0B',
      type: 'quantity',
      target: 25,
      unit: 'pages',
      schedule: { type: 'daily' },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 2,
      createdAt: startKey,
    },
    {
      id: 'demo-meditation',
      name: 'Breathwork & Stillness',
      notes: 'Box breathing or quiet guided session after waking.',
      categoryId: 'cat-mind',
      icon: 'wind',
      color: '#818CF8',
      type: 'duration',
      target: 15,
      unit: 'min',
      schedule: { type: 'daily' },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 3,
      createdAt: startKey,
    },
    {
      id: 'demo-walk',
      name: 'Outdoor Walk',
      notes: 'Midday sunlight walk away from screens.',
      categoryId: 'cat-fitness',
      icon: 'footprints',
      color: '#10B981',
      type: 'duration',
      target: 30,
      unit: 'min',
      schedule: { type: 'daily' },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 4,
      createdAt: startKey,
    },
    {
      id: 'demo-strength',
      name: 'Strength Training',
      notes: 'Progressive overload full-body or upper/lower split.',
      categoryId: 'cat-fitness',
      icon: 'dumbbell',
      color: '#14B8A6',
      type: 'boolean',
      target: 1,
      schedule: { type: 'weekly', weeklyTarget: 4 },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 5,
      createdAt: startKey,
    },
    {
      id: 'demo-journal',
      name: 'Evening Reflection',
      notes: 'Three bullet points: one win, one lesson, tomorrow’s priority.',
      categoryId: 'cat-mind',
      icon: 'pen',
      color: '#A78BFA',
      type: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 6,
      createdAt: addDays(todayKey, -95),
    },
    {
      id: 'demo-sleep',
      name: 'Screens Off by 10:30',
      notes: 'Phone on charger outside the bedroom.',
      categoryId: 'cat-health',
      icon: 'moon',
      color: '#34D399',
      type: 'boolean',
      target: 1,
      schedule: { type: 'daily' },
      archived: false,
      paused: false,
      pausedRanges: [],
      order: 7,
      createdAt: addDays(todayKey, -110),
    },
    {
      id: 'demo-language',
      name: 'Language Practice',
      notes: 'Paused during travel week without breaking history.',
      categoryId: 'cat-learning',
      icon: 'languages',
      color: '#FB923C',
      type: 'duration',
      target: 20,
      unit: 'min',
      schedule: { type: 'daily' },
      archived: false,
      paused: true,
      pausedRanges: [{ from: addDays(todayKey, -4), to: null }],
      order: 8,
      createdAt: addDays(todayKey, -120),
    },
  ];

  // Realistic base probabilities per habit
  const baseProb: Record<string, number> = {
    'demo-water': 0.88,
    'demo-deepwork': 0.82,
    'demo-reading': 0.72,
    'demo-meditation': 0.84,
    'demo-walk': 0.78,
    'demo-strength': 0.56,
    'demo-journal': 0.65,
    'demo-sleep': 0.58,
    'demo-language': 0.68,
  };

  const sampleNotes = [
    'Felt energized after this session.',
    'Kept the pace steady despite a busy morning.',
    'Slightly later than usual, still got it done.',
    'Great flow state today.',
  ];

  const records: Record<string, Record<string, HabitEntry>> = {};
  for (const h of habits) {
    records[h.id] = {};
  }

  for (let i = 0; i < 140; i++) {
    const dk = addDays(startKey, i);
    const dow = getWeekday(dk);
    const isToday = dk === todayKey;
    const isRecentWeek = i >= 133;
    const isPriorWeek = i >= 126 && i < 133;

    // Give Friday & Tuesday a realistic lift so insights engine has authentic pattern
    const weekdayBoost = dow === 5 ? 0.12 : dow === 2 ? 0.08 : dow === 0 ? -0.1 : 0;

    for (const h of habits) {
      if (dk < h.createdAt) continue;
      if (!isHabitScheduledOnDate(h, dk) && h.schedule.type !== 'weekly') continue;
      if (h.paused && h.pausedRanges.some((r) => dk >= r.from && (r.to === null || dk <= r.to))) {
        continue;
      }

      let prob = baseProb[h.id] ?? 0.7;
      if (h.schedule.type !== 'weekly') {
        prob += weekdayBoost;
      }
      // Subtle upward trend for reading & deep focus over recent week
      if (h.id === 'demo-reading' && isRecentWeek) prob = 0.95;
      if (h.id === 'demo-reading' && isPriorWeek) prob = 0.45;
      if (h.id === 'demo-deepwork' && isRecentWeek) prob = 0.94;
      if (h.id === 'demo-journal' && isRecentWeek) prob = 0.85;
      if (h.id === 'demo-sleep' && isRecentWeek) prob = 0.32;
      if (h.id === 'demo-sleep' && isPriorWeek) prob = 0.82;

      // Ensure realistic active streaks on today / yesterday for key habits
      if (isToday) {
        if (['demo-water', 'demo-deepwork', 'demo-meditation', 'demo-walk'].includes(h.id)) {
          const val = h.type === 'boolean' ? 1 : h.target;
          records[h.id][dk] = {
            date: dk,
            value: val,
            completed: true,
            updatedAt: Date.now() - Math.floor(rand() * 14_400_000),
          };
        } else if (h.id === 'demo-reading') {
          // Partially completed today so user can interactively finish it
          records[h.id][dk] = {
            date: dk,
            value: 15,
            completed: false,
            updatedAt: Date.now() - 3_600_000,
          };
        }
        continue;
      }

      // Strong last 12 days for hydration & meditation to showcase streaks
      const forceDone =
        (h.id === 'demo-water' && i >= 126) ||
        (h.id === 'demo-meditation' && i >= 129) ||
        (h.id === 'demo-walk' && i >= 133);

      const completed = forceDone || rand() < Math.min(0.97, Math.max(0.15, prob));

      if (completed) {
        const val = h.type === 'boolean' ? 1 : h.target;
        const addNote = rand() < 0.06;
        records[h.id][dk] = {
          date: dk,
          value: val,
          completed: true,
          note: addNote ? sampleNotes[Math.floor(rand() * sampleNotes.length)] : undefined,
          updatedAt: Date.now() - (140 - i) * 86_400_000,
        };
      } else if (h.type !== 'boolean' && rand() < 0.4) {
        // Partial progress recorded on some incomplete days
        const partial = Math.max(1, Math.round(h.target * (0.25 + rand() * 0.55)));
        records[h.id][dk] = {
          date: dk,
          value: Math.min(h.target - 1, partial),
          completed: false,
          updatedAt: Date.now() - (140 - i) * 86_400_000,
        };
      }
    }
  }

  return {
    version: WORKSPACE_SCHEMA_VERSION,
    habits,
    categories,
    records,
    settings: { ...DEFAULT_SETTINGS, weekStartsOn: 0 },
    schedule: DEFAULT_ALGERIA_SCHEDULE.map((s) => ({ ...s })),
    recapNotes: {},
    lastUpdated: Date.now(),
  };
}
