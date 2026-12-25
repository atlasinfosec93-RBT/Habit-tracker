export type HabitType = 'boolean' | 'quantity' | 'duration';

export type ScheduleType = 'daily' | 'weekly' | 'custom';

export interface PauseRange {
  from: string; // YYYY-MM-DD inclusive
  to: string | null; // YYYY-MM-DD inclusive, or null if currently paused
}

export interface HabitSchedule {
  type: ScheduleType;
  /** Used when type === 'custom' (0 = Sunday .. 6 = Saturday) */
  daysOfWeek?: number[];
  /** Used when type === 'weekly' (number of completions desired per week) */
  weeklyTarget?: number;
}

export interface Habit {
  id: string;
  name: string;
  notes?: string;
  categoryId: string;
  icon: string;
  color: string;
  type: HabitType;
  /** Target value per scheduled day (1 for boolean, e.g. 8 for glasses, 30 for min) */
  target: number;
  /** Display unit for quantity/duration (e.g., "glasses", "pages", "min") */
  unit?: string;
  schedule: HabitSchedule;
  archived: boolean;
  paused: boolean;
  pausedRanges: PauseRange[];
  order: number;
  createdAt: string; // YYYY-MM-DD local date
}

export interface HabitEntry {
  date: string; // YYYY-MM-DD
  value: number;
  completed: boolean;
  note?: string;
  updatedAt: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  order: number;
}

export type ThemeMode = 'tactical' | 'cozy';

export interface AppSettings {
  weekStartsOn: 0 | 1; // 0 = Sunday, 1 = Monday
  showMotivationalNote: boolean;
  compactCards: boolean;
  enableCelebrations: boolean;
  soundEffects: boolean;
  haptics: boolean;
  themeMode: ThemeMode;
}

export type HabitDomain = 'study' | 'lifestyle' | 'general';

export interface SchoolSession {
  id: string;
  dayOfWeek: number; // 0 = Dimanche (Sun) .. 4 = Jeudi (Thu) .. 6 = Sam (Sat)
  startTime: string; // HH:mm e.g. "08:00"
  endTime: string; // HH:mm e.g. "10:00"
  subject: string;
  color: string;
  note?: string;
}

export interface RecapNote {
  windowKey: string; // endDateKey of the 9-day window
  wins: string;
  toReview: string;
  nextFocus: string;
  updatedAt: number;
}

export interface WorkspaceData {
  version: number;
  habits: Habit[];
  categories: Category[];
  records: Record<string, Record<string, HabitEntry>>;
  settings: AppSettings;
  schedule?: SchoolSession[];
  recapNotes?: Record<string, RecapNote>;
  lastUpdated: number;
}

export type NavRoute =
  | 'overview'
  | 'today'
  | 'schedule'
  | 'recap'
  | 'lifestyle'
  | 'habits'
  | 'analytics'
  | 'calendar'
  | 'categories'
  | 'settings';

export type TrendGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const WORKSPACE_SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS: AppSettings = {
  weekStartsOn: 1,
  showMotivationalNote: true,
  compactCards: false,
  enableCelebrations: true,
  soundEffects: true,
  haptics: true,
  themeMode: 'tactical',
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-health', name: 'Health', color: '#10B981', icon: 'heart', order: 0 },
  { id: 'cat-focus', name: 'Deep Work', color: '#3B82F6', icon: 'brain', order: 1 },
  { id: 'cat-fitness', name: 'Movement', color: '#14B8A6', icon: 'dumbbell', order: 2 },
  { id: 'cat-mind', name: 'Mindfulness', color: '#6366F1', icon: 'sparkles', order: 3 },
  { id: 'cat-learning', name: 'Learning', color: '#F59E0B', icon: 'book', order: 4 },
];
