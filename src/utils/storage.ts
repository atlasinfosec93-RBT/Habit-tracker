import {
  AppSettings,
  Category,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  Habit,
  HabitEntry,
  RecapNote,
  SchoolSession,
  WORKSPACE_SCHEMA_VERSION,
  WorkspaceData,
} from '../types/habit';
import { isValidDateKey } from './dates';

export const USER_STORAGE_KEY = 'cadence_user_workspace_v1';
export const DEMO_STORAGE_KEY = 'cadence_demo_workspace_v1';
export const MODE_STORAGE_KEY = 'cadence_active_mode_v1';

export function createEmptyWorkspace(): WorkspaceData {
  return {
    version: WORKSPACE_SCHEMA_VERSION,
    habits: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    records: {},
    settings: { ...DEFAULT_SETTINGS },
    schedule: [],
    recapNotes: {},
    lastUpdated: Date.now(),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeCategory(raw: unknown, fallbackOrder: number): Category | null {
  if (!isObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  return {
    id: raw.id.trim(),
    name: raw.name.trim().slice(0, 40),
    color: typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#10B981',
    icon: typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon.trim() : 'circle',
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : fallbackOrder,
  };
}

const TIME_REGEX = /^\d{2}:\d{2}$/;

function sanitizeSchoolSession(raw: unknown): SchoolSession | null {
  if (!isObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.subject !== 'string' || !raw.subject.trim()) return null;
  const dow = typeof raw.dayOfWeek === 'number' && raw.dayOfWeek >= 0 && raw.dayOfWeek <= 6 ? Math.round(raw.dayOfWeek) : 0;
  const startTime = typeof raw.startTime === 'string' && TIME_REGEX.test(raw.startTime) ? raw.startTime : '08:00';
  const endTime = typeof raw.endTime === 'string' && TIME_REGEX.test(raw.endTime) ? raw.endTime : '09:00';
  return {
    id: raw.id.trim(),
    dayOfWeek: dow,
    startTime,
    endTime,
    subject: raw.subject.trim().slice(0, 60),
    color: typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#3B82F6',
    note: typeof raw.note === 'string' && raw.note.trim() ? raw.note.slice(0, 200) : undefined,
  };
}

function sanitizeRecapNotes(raw: unknown): Record<string, RecapNote> {
  const out: Record<string, RecapNote> = {};
  if (!isObject(raw)) return out;
  for (const [key, val] of Object.entries(raw)) {
    if (!isValidDateKey(key) || !isObject(val)) continue;
    out[key] = {
      windowKey: key,
      wins: typeof val.wins === 'string' ? val.wins.slice(0, 1000) : '',
      toReview: typeof val.toReview === 'string' ? val.toReview.slice(0, 1000) : '',
      nextFocus: typeof val.nextFocus === 'string' ? val.nextFocus.slice(0, 1000) : '',
      updatedAt: typeof val.updatedAt === 'number' && Number.isFinite(val.updatedAt) ? val.updatedAt : Date.now(),
    };
  }
  return out;
}

function sanitizeHabit(raw: unknown, fallbackOrder: number, defaultCategoryId: string): Habit | null {
  if (!isObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;

  const type = raw.type === 'quantity' || raw.type === 'duration' || raw.type === 'boolean' ? raw.type : 'boolean';
  const schedRaw = isObject(raw.schedule) ? raw.schedule : {};
  const schedType =
    schedRaw.type === 'weekly' || schedRaw.type === 'custom' || schedRaw.type === 'daily'
      ? schedRaw.type
      : 'daily';

  const daysOfWeek = Array.isArray(schedRaw.daysOfWeek)
    ? schedRaw.daysOfWeek.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6)
    : undefined;

  const weeklyTarget =
    typeof schedRaw.weeklyTarget === 'number' && Number.isFinite(schedRaw.weeklyTarget)
      ? Math.max(1, Math.min(7, Math.round(schedRaw.weeklyTarget)))
      : undefined;

  const pausedRanges = Array.isArray(raw.pausedRanges)
    ? raw.pausedRanges
        .filter(isObject)
        .filter((r) => typeof r.from === 'string' && isValidDateKey(r.from))
        .map((r) => ({
          from: r.from as string,
          to: typeof r.to === 'string' && isValidDateKey(r.to) ? r.to : null,
        }))
    : [];

  const target =
    type === 'boolean'
      ? 1
      : typeof raw.target === 'number' && Number.isFinite(raw.target) && raw.target > 0
      ? Math.round(raw.target * 100) / 100
      : 1;

  const createdAt =
    typeof raw.createdAt === 'string' && isValidDateKey(raw.createdAt)
      ? raw.createdAt
      : '2026-01-01';

  return {
    id: raw.id.trim(),
    name: raw.name.trim().slice(0, 80),
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 500) : undefined,
    categoryId:
      typeof raw.categoryId === 'string' && raw.categoryId.trim() ? raw.categoryId.trim() : defaultCategoryId,
    icon: typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon.trim() : 'target',
    color: typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#10B981',
    type,
    target,
    unit: typeof raw.unit === 'string' ? raw.unit.trim().slice(0, 24) : undefined,
    schedule: {
      type: schedType,
      ...(schedType === 'custom' ? { daysOfWeek: daysOfWeek && daysOfWeek.length > 0 ? daysOfWeek : [1, 2, 3, 4, 5] } : {}),
      ...(schedType === 'weekly' ? { weeklyTarget: weeklyTarget ?? 3 } : {}),
    },
    archived: Boolean(raw.archived),
    paused: Boolean(raw.paused),
    pausedRanges,
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : fallbackOrder,
    createdAt,
  };
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!isObject(raw)) return { ...DEFAULT_SETTINGS };
  return {
    weekStartsOn: raw.weekStartsOn === 0 || raw.weekStartsOn === 1 ? raw.weekStartsOn : DEFAULT_SETTINGS.weekStartsOn,
    showMotivationalNote:
      typeof raw.showMotivationalNote === 'boolean'
        ? raw.showMotivationalNote
        : DEFAULT_SETTINGS.showMotivationalNote,
    compactCards: typeof raw.compactCards === 'boolean' ? raw.compactCards : DEFAULT_SETTINGS.compactCards,
    enableCelebrations:
      typeof raw.enableCelebrations === 'boolean'
        ? raw.enableCelebrations
        : DEFAULT_SETTINGS.enableCelebrations,
    soundEffects:
      typeof raw.soundEffects === 'boolean'
        ? raw.soundEffects
        : DEFAULT_SETTINGS.soundEffects,
    haptics:
      typeof raw.haptics === 'boolean'
        ? raw.haptics
        : DEFAULT_SETTINGS.haptics,
    themeMode: raw.themeMode === 'cozy' || raw.themeMode === 'tactical' ? raw.themeMode : DEFAULT_SETTINGS.themeMode,
  };
}

export interface ValidationResult {
  ok: boolean;
  data?: WorkspaceData;
  error?: string;
  warnings: string[];
}

export function validateWorkspaceObject(input: unknown): ValidationResult {
  const warnings: string[] = [];
  if (!isObject(input)) {
    return { ok: false, error: 'Backup file must contain a JSON object.', warnings };
  }
  if (!Array.isArray(input.habits)) {
    return { ok: false, error: 'Missing required "habits" array.', warnings };
  }

  const rawCategories = Array.isArray(input.categories) ? input.categories : DEFAULT_CATEGORIES;
  const categories = rawCategories
    .map((c, idx) => sanitizeCategory(c, idx))
    .filter((c): c is Category => c !== null);

  if (categories.length === 0) {
    categories.push(...DEFAULT_CATEGORIES.map((c) => ({ ...c })));
    warnings.push('Restored default categories because none were valid.');
  }

  const categoryIds = new Set(categories.map((c) => c.id));
  const fallbackCategoryId = categories[0].id;

  const habits = input.habits
    .map((h, idx) => sanitizeHabit(h, idx, fallbackCategoryId))
    .filter((h): h is Habit => h !== null)
    .map((h) => (categoryIds.has(h.categoryId) ? h : { ...h, categoryId: fallbackCategoryId }));

  const skippedHabits = input.habits.length - habits.length;
  if (skippedHabits > 0) {
    warnings.push(`Skipped ${skippedHabits} malformed habit ${skippedHabits === 1 ? 'entry' : 'entries'}.`);
  }

  const records: Record<string, Record<string, HabitEntry>> = {};
  if (isObject(input.records)) {
    let skippedEntries = 0;
    for (const [habitId, dayMap] of Object.entries(input.records)) {
      if (!isObject(dayMap)) continue;
      const cleanMap: Record<string, HabitEntry> = {};
      for (const [dateKey, rawEntry] of Object.entries(dayMap)) {
        if (!isValidDateKey(dateKey) || !isObject(rawEntry)) {
          skippedEntries += 1;
          continue;
        }
        const value =
          typeof rawEntry.value === 'number' && Number.isFinite(rawEntry.value) && rawEntry.value >= 0
            ? rawEntry.value
            : rawEntry.completed
            ? 1
            : 0;
        cleanMap[dateKey] = {
          date: dateKey,
          value,
          completed: Boolean(rawEntry.completed),
          note: typeof rawEntry.note === 'string' ? rawEntry.note.slice(0, 500) : undefined,
          updatedAt:
            typeof rawEntry.updatedAt === 'number' && Number.isFinite(rawEntry.updatedAt)
              ? rawEntry.updatedAt
              : Date.now(),
        };
      }
      if (Object.keys(cleanMap).length > 0) {
        records[habitId] = cleanMap;
      }
    }
    if (skippedEntries > 0) {
      warnings.push(`Ignored ${skippedEntries} invalid history record(s).`);
    }
  }

  const schedule = Array.isArray(input.schedule)
    ? input.schedule.map(sanitizeSchoolSession).filter((s): s is SchoolSession => s !== null)
    : [];

  const recapNotes = sanitizeRecapNotes(input.recapNotes);

  return {
    ok: true,
    data: {
      version: WORKSPACE_SCHEMA_VERSION,
      habits,
      categories,
      records,
      settings: sanitizeSettings(input.settings),
      schedule,
      recapNotes,
      lastUpdated:
        typeof input.lastUpdated === 'number' && Number.isFinite(input.lastUpdated)
          ? input.lastUpdated
          : Date.now(),
    },
    warnings,
  };
}

export function safeParseWorkspace(rawJson: string): ValidationResult {
  try {
    const parsed = JSON.parse(rawJson);
    return validateWorkspaceObject(parsed);
  } catch {
    return {
      ok: false,
      error: 'The stored data could not be parsed as valid JSON.',
      warnings: [],
    };
  }
}

export function serializeWorkspace(data: WorkspaceData): string {
  return JSON.stringify(
    {
      ...data,
      version: WORKSPACE_SCHEMA_VERSION,
      lastUpdated: Date.now(),
    },
    null,
    2
  );
}

export function loadWorkspaceFromStorage(key: string): {
  data: WorkspaceData;
  corrupted: boolean;
  errorMessage?: string;
} {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return { data: createEmptyWorkspace(), corrupted: false };
    }
    const result = safeParseWorkspace(raw);
    if (!result.ok || !result.data) {
      return {
        data: createEmptyWorkspace(),
        corrupted: true,
        errorMessage: result.error ?? 'Saved data was corrupted.',
      };
    }
    return { data: result.data, corrupted: false };
  } catch {
    return {
      data: createEmptyWorkspace(),
      corrupted: true,
      errorMessage: 'Unable to access browser local storage.',
    };
  }
}

export function saveWorkspaceToStorage(key: string, data: WorkspaceData): boolean {
  try {
    window.localStorage.setItem(key, serializeWorkspace(data));
    return true;
  } catch {
    return false;
  }
}
