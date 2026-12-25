import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppSettings,
  Category,
  Habit,
  HabitEntry,
  NavRoute,
  RecapNote,
  SchoolSession,
  WorkspaceData,
} from '../types/habit';
import {
  ALGERIA_CATEGORIES,
  ALGERIA_LIFESTYLE_TEMPLATES,
  ALGERIA_STUDY_TEMPLATES,
  DEFAULT_ALGERIA_SCHEDULE,
} from '../utils/algeriaPack';
import { addDays, getTodayKey } from '../utils/dates';
import { getDailySummary } from '../utils/analytics';
import { playSoftChime, triggerHaptic } from '../utils/haptics';
import { buildDemoWorkspace } from '../utils/demoData';
import {
  createEmptyWorkspace,
  DEMO_STORAGE_KEY,
  loadWorkspaceFromStorage,
  MODE_STORAGE_KEY,
  saveWorkspaceToStorage,
  USER_STORAGE_KEY,
  validateWorkspaceObject,
} from '../utils/storage';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'emerald' | 'blue' | 'amber' | 'neutral';
  action?: ToastAction;
}

interface HabitContextValue {
  workspace: WorkspaceData;
  todayKey: string;
  isDemoMode: boolean;
  storageCorrupted: boolean;
  storageError?: string;
  isHydrating: boolean;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone'], action?: ToastAction) => void;
  dismissToast: () => void;
  celebrationPulse: number;
  dayCompletePulse: number;

  // Demo mode isolation
  enterDemoMode: (reset?: boolean) => void;
  exitDemoMode: () => void;
  resetDemoData: () => void;
  clearStorageCorruptionNotice: () => void;

  // Habit CRUD & lifecycle
  addHabit: (input: Omit<Habit, 'id' | 'order' | 'archived' | 'paused' | 'pausedRanges' | 'createdAt'> & { createdAt?: string }) => Habit;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id'>>) => void;
  deleteHabit: (id: string) => void;
  toggleArchiveHabit: (id: string) => void;
  togglePauseHabit: (id: string) => void;
  reorderHabits: (orderedIds: string[]) => void;

  // Completion logging
  toggleHabitCompletion: (habitId: string, dateKey: string) => void;
  setHabitProgress: (habitId: string, dateKey: string, value: number, note?: string) => void;
  incrementHabitProgress: (habitId: string, dateKey: string, step?: number) => void;
  updateEntryNote: (habitId: string, dateKey: string, note: string) => void;

  // Categories
  addCategory: (name: string, color: string, icon: string) => Category;
  updateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void;
  deleteCategory: (id: string) => void;

  // Settings & backup/restore
  updateSettings: (patch: Partial<AppSettings>) => void;
  importWorkspaceData: (rawJson: string) => { ok: boolean; error?: string; warnings: string[] };
  resetUserWorkspace: () => void;

  // Algeria study & lifestyle pack + modifiable school schedule + 9-day recap notes
  loadAlgeriaPack: (scope: 'both' | 'study' | 'lifestyle') => number;
  addSchoolSession: (session: Omit<SchoolSession, 'id'>) => void;
  updateSchoolSession: (id: string, patch: Partial<Omit<SchoolSession, 'id'>>) => void;
  deleteSchoolSession: (id: string) => void;
  resetDefaultAlgeriaSchedule: () => void;
  saveRecapNote: (windowKey: string, note: Omit<RecapNote, 'windowKey' | 'updatedAt'>) => void;
}

const HabitContext = createContext<HabitContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function HabitProvider({ children }: { children: ReactNode }) {
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [activeRoute, setActiveRoute] = useState<NavRoute>('overview');
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [celebrationPulse, setCelebrationPulse] = useState<number>(0);
  const [dayCompletePulse, setDayCompletePulse] = useState<number>(0);

  // Separate user & demo state in memory and localStorage
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('demo') === '1') return true;
      return window.localStorage.getItem(MODE_STORAGE_KEY) === 'demo';
    } catch {
      return false;
    }
  });

  const [userState, setUserState] = useState<{
    data: WorkspaceData;
    corrupted: boolean;
    errorMessage?: string;
  }>(() => loadWorkspaceFromStorage(USER_STORAGE_KEY));

  const [demoData, setDemoData] = useState<WorkspaceData>(() => {
    const loaded = loadWorkspaceFromStorage(DEMO_STORAGE_KEY);
    if (loaded.corrupted || loaded.data.habits.length === 0) {
      return buildDemoWorkspace(getTodayKey());
    }
    return loaded.data;
  });

  // Update todayKey automatically if app stays open across midnight
  useEffect(() => {
    const interval = window.setInterval(() => {
      const fresh = getTodayKey();
      setTodayKey((prev) => (prev === fresh ? prev : fresh));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Subtle initial skeleton settle (fast, never slows user)
  useEffect(() => {
    const t = window.setTimeout(() => setIsHydrating(false), 180);
    return () => window.clearTimeout(t);
  }, []);

  // Persist active mode flag
  useEffect(() => {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, isDemoMode ? 'demo' : 'user');
    } catch {
      // Ignore storage quota / privacy mode issues
    }
  }, [isDemoMode]);

  // Persist user workspace independently
  useEffect(() => {
    saveWorkspaceToStorage(USER_STORAGE_KEY, userState.data);
  }, [userState.data]);

  // Persist demo workspace independently
  useEffect(() => {
    if (isDemoMode) {
      saveWorkspaceToStorage(DEMO_STORAGE_KEY, demoData);
    }
  }, [demoData, isDemoMode]);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'neutral', action?: ToastAction) => {
      const id = Date.now();
      setToast({ id, text, tone, action });
      window.setTimeout(
        () => {
          setToast((curr) => (curr?.id === id ? null : curr));
        },
        action ? 5200 : 3200
      );
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const workspace = isDemoMode ? demoData : userState.data;

  // Always hold the latest synchronous workspace snapshot so rapid consecutive taps never miss state
  const demoRef = useRef(demoData);
  const userRef = useRef(userState.data);
  useEffect(() => {
    demoRef.current = demoData;
  }, [demoData]);
  useEffect(() => {
    userRef.current = userState.data;
  }, [userState.data]);

  // Apply active theme mode (tactical dark vs cozy warm rose-pearl) to document root
  useEffect(() => {
    const mode = workspace.settings.themeMode ?? 'tactical';
    document.documentElement.setAttribute('data-theme', mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', mode === 'cozy' ? '#FAF4F2' : '#09090B');
    }
  }, [workspace.settings.themeMode]);

  const mutateActiveWorkspace = useCallback(
    (updater: (prev: WorkspaceData) => WorkspaceData) => {
      if (isDemoMode) {
        const next = { ...updater(demoRef.current), lastUpdated: Date.now() };
        demoRef.current = next;
        setDemoData(next);
      } else {
        const next = { ...updater(userRef.current), lastUpdated: Date.now() };
        userRef.current = next;
        setUserState((prev) => ({
          ...prev,
          data: next,
        }));
      }
    },
    [isDemoMode]
  );

  const triggerCelebrationIfEnabled = useCallback(
    (enabled: boolean) => {
      if (enabled) {
        setCelebrationPulse((n) => n + 1);
      }
    },
    []
  );

  const fireDayCompletePulse = useCallback(() => {
    const id = Date.now();
    setDayCompletePulse(id);
    window.setTimeout(() => {
      setDayCompletePulse((curr) => (curr === id ? 0 : curr));
    }, 2000);
  }, []);

  const enterDemoMode = useCallback(
    (reset = false) => {
      if (reset) {
        const fresh = buildDemoWorkspace(getTodayKey());
        setDemoData(fresh);
        saveWorkspaceToStorage(DEMO_STORAGE_KEY, fresh);
      }
      setIsDemoMode(true);
      showToast('Demo workspace active. Your personal data stays separate.', 'blue');
    },
    [showToast]
  );

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
    showToast('Returned to your personal workspace.', 'neutral');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    const fresh = buildDemoWorkspace(getTodayKey());
    setDemoData(fresh);
    saveWorkspaceToStorage(DEMO_STORAGE_KEY, fresh);
    showToast('Demo dataset refreshed.', 'blue');
  }, [showToast]);

  const clearStorageCorruptionNotice = useCallback(() => {
    setUserState((prev) => ({ ...prev, corrupted: false, errorMessage: undefined }));
  }, []);

  const addHabit = useCallback(
    (
      input: Omit<Habit, 'id' | 'order' | 'archived' | 'paused' | 'pausedRanges' | 'createdAt'> & {
        createdAt?: string;
      }
    ): Habit => {
      const createdAt = input.createdAt ?? todayKey;
      let createdHabit!: Habit;
      mutateActiveWorkspace((prev) => {
        const maxOrder = prev.habits.reduce((m, h) => Math.max(m, h.order), -1);
        createdHabit = {
          ...input,
          id: makeId('habit'),
          order: maxOrder + 1,
          archived: false,
          paused: false,
          pausedRanges: [],
          createdAt,
        };
        return {
          ...prev,
          habits: [...prev.habits, createdHabit],
        };
      });
      showToast(`Created "${input.name}"`, 'emerald');
      return createdHabit;
    },
    [mutateActiveWorkspace, showToast, todayKey]
  );

  const updateHabit = useCallback(
    (id: string, patch: Partial<Omit<Habit, 'id'>>) => {
      mutateActiveWorkspace((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
      }));
      showToast('Habit updated', 'neutral');
    },
    [mutateActiveWorkspace, showToast]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      const currentWs = isDemoMode ? demoRef.current : userRef.current;
      const target = currentWs.habits.find((h) => h.id === id);
      if (!target) return;
      const savedRecords = currentWs.records[id];

      mutateActiveWorkspace((prev) => {
        const nextRecords = { ...prev.records };
        delete nextRecords[id];
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== id),
          records: nextRecords,
        };
      });

      showToast(`Deleted "${target.name}"`, 'neutral', {
        label: 'Undo',
        onClick: () => {
          mutateActiveWorkspace((prev) => {
            if (prev.habits.some((h) => h.id === target.id)) return prev;
            const nextRecords = savedRecords
              ? { ...prev.records, [target.id]: savedRecords }
              : prev.records;
            return {
              ...prev,
              habits: [...prev.habits, target].sort((a, b) => a.order - b.order),
              records: nextRecords,
            };
          });
          setToast(null);
        },
      });
    },
    [demoData, userState.data, isDemoMode, mutateActiveWorkspace, showToast]
  );

  const toggleArchiveHabit = useCallback(
    (id: string) => {
      mutateActiveWorkspace((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== id) return h;
          const archived = !h.archived;
          showToast(archived ? `Archived "${h.name}"` : `Restored "${h.name}"`, 'neutral');
          return { ...h, archived };
        });
        return { ...prev, habits: nextHabits };
      });
    },
    [mutateActiveWorkspace, showToast]
  );

  const togglePauseHabit = useCallback(
    (id: string) => {
      mutateActiveWorkspace((prev) => {
        const nextHabits = prev.habits.map((h) => {
          if (h.id !== id) return h;
          if (!h.paused) {
            showToast(`Paused "${h.name}" — streaks preserved`, 'amber');
            return {
              ...h,
              paused: true,
              pausedRanges: [...h.pausedRanges, { from: todayKey, to: null }],
            };
          } else {
            // Close active pause range cleanly
            const nextRanges = h.pausedRanges
              .map((r) => {
                if (r.to !== null) return r;
                const end = addDays(todayKey, -1);
                if (end < r.from) return null; // Paused & resumed same day
                return { from: r.from, to: end };
              })
              .filter((r): r is { from: string; to: string | null } => r !== null);
            showToast(`Resumed "${h.name}"`, 'emerald');
            return {
              ...h,
              paused: false,
              pausedRanges: nextRanges,
            };
          }
        });
        return { ...prev, habits: nextHabits };
      });
    },
    [mutateActiveWorkspace, showToast, todayKey]
  );

  const reorderHabits = useCallback(
    (orderedIds: string[]) => {
      mutateActiveWorkspace((prev) => {
        const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h
          ),
        };
      });
    },
    [mutateActiveWorkspace]
  );

  const toggleHabitCompletion = useCallback(
    (habitId: string, dateKey: string) => {
      const currentWs = isDemoMode ? demoRef.current : userRef.current;
      const habit = currentWs.habits.find((h) => h.id === habitId);
      if (!habit) return;
      const existing = currentWs.records[habitId]?.[dateKey];
      const wasCompleted = Boolean(
        existing && (existing.completed || (habit.type !== 'boolean' && existing.value >= habit.target))
      );
      const nextCompleted = !wasCompleted;
      const nextValue = nextCompleted ? (habit.type === 'boolean' ? 1 : habit.target) : 0;

      const entry: HabitEntry = {
        date: dateKey,
        value: nextValue,
        completed: nextCompleted,
        note: existing?.note,
        updatedAt: Date.now(),
      };

      const prevRecords = currentWs.records;
      const nextRecords = {
        ...prevRecords,
        [habitId]: {
          ...(prevRecords[habitId] ?? {}),
          [dateKey]: entry,
        },
      };

      mutateActiveWorkspace((prev) => ({
        ...prev,
        records: {
          ...prev.records,
          [habitId]: {
            ...(prev.records[habitId] ?? {}),
            [dateKey]: entry,
          },
        },
      }));

      const soundOn = currentWs.settings.soundEffects ?? true;
      const hapticsOn = currentWs.settings.haptics ?? true;

      if (nextCompleted) {
        let hitPerfectDay = false;
        if (dateKey === todayKey && currentWs.settings.enableCelebrations) {
          const active = currentWs.habits.filter((h) => !h.archived);
          const before = getDailySummary(active, prevRecords, todayKey);
          const after = getDailySummary(active, nextRecords, todayKey);
          hitPerfectDay = after.totalDue > 0 && after.percentage === 100 && before.percentage < 100;
          triggerCelebrationIfEnabled(true);
        }
        if (hitPerfectDay) {
          triggerHaptic('celebrate', hapticsOn);
          playSoftChime('celebrate', soundOn);
          fireDayCompletePulse();
        } else {
          triggerHaptic('complete', hapticsOn);
          playSoftChime('complete', soundOn);
        }
      } else {
        triggerHaptic('undo', hapticsOn);
        playSoftChime('undo', soundOn);
      }
    },
    [demoData, userState.data, isDemoMode, mutateActiveWorkspace, todayKey, triggerCelebrationIfEnabled, fireDayCompletePulse]
  );

  const setHabitProgress = useCallback(
    (habitId: string, dateKey: string, value: number, note?: string) => {
      const currentWs = isDemoMode ? demoRef.current : userRef.current;
      const habit = currentWs.habits.find((h) => h.id === habitId);
      if (!habit) return;
      const cleanValue = Math.max(0, Math.round(value * 100) / 100);
      const existing = currentWs.records[habitId]?.[dateKey];
      const wasCompleted = Boolean(existing?.completed);
      const completed = habit.type === 'boolean' ? cleanValue >= 1 : cleanValue >= habit.target;

      const entry: HabitEntry = {
        date: dateKey,
        value: cleanValue,
        completed,
        note: note !== undefined ? note : existing?.note,
        updatedAt: Date.now(),
      };

      const prevRecords = currentWs.records;
      const nextRecords = {
        ...prevRecords,
        [habitId]: {
          ...(prevRecords[habitId] ?? {}),
          [dateKey]: entry,
        },
      };

      mutateActiveWorkspace((prev) => ({
        ...prev,
        records: {
          ...prev.records,
          [habitId]: {
            ...(prev.records[habitId] ?? {}),
            [dateKey]: entry,
          },
        },
      }));

      if (completed && !wasCompleted) {
        const soundOn = currentWs.settings.soundEffects ?? true;
        const hapticsOn = currentWs.settings.haptics ?? true;
        if (dateKey === todayKey && currentWs.settings.enableCelebrations) {
          const active = currentWs.habits.filter((h) => !h.archived);
          const before = getDailySummary(active, prevRecords, todayKey);
          const after = getDailySummary(active, nextRecords, todayKey);
          triggerCelebrationIfEnabled(true);
          if (after.totalDue > 0 && after.percentage === 100 && before.percentage < 100) {
            triggerHaptic('celebrate', hapticsOn);
            playSoftChime('celebrate', soundOn);
            fireDayCompletePulse();
            return;
          }
        }
        triggerHaptic('complete', hapticsOn);
        playSoftChime('complete', soundOn);
      }
    },
    [demoData, userState.data, isDemoMode, mutateActiveWorkspace, todayKey, triggerCelebrationIfEnabled, fireDayCompletePulse]
  );

  const incrementHabitProgress = useCallback(
    (habitId: string, dateKey: string, step?: number) => {
      const currentWs = isDemoMode ? demoRef.current : userRef.current;
      const habit = currentWs.habits.find((h) => h.id === habitId);
      if (!habit) return;
      const existing = currentWs.records[habitId]?.[dateKey];
      const delta = step ?? (habit.type === 'duration' ? (habit.target >= 45 ? 15 : 5) : 1);
      const nextValue = Math.max(0, Math.round(((existing?.value ?? 0) + delta) * 100) / 100);
      const wasCompleted = Boolean(existing?.completed);
      const completed = habit.type === 'boolean' ? nextValue >= 1 : nextValue >= habit.target;

      const entry: HabitEntry = {
        date: dateKey,
        value: nextValue,
        completed,
        note: existing?.note,
        updatedAt: Date.now(),
      };

      const prevRecords = currentWs.records;
      const nextRecords = {
        ...prevRecords,
        [habitId]: {
          ...(prevRecords[habitId] ?? {}),
          [dateKey]: entry,
        },
      };

      mutateActiveWorkspace((prev) => ({
        ...prev,
        records: {
          ...prev.records,
          [habitId]: {
            ...(prev.records[habitId] ?? {}),
            [dateKey]: entry,
          },
        },
      }));

      const soundOn = currentWs.settings.soundEffects ?? true;
      const hapticsOn = currentWs.settings.haptics ?? true;
      if (completed && !wasCompleted) {
        if (dateKey === todayKey && currentWs.settings.enableCelebrations) {
          const active = currentWs.habits.filter((h) => !h.archived);
          const before = getDailySummary(active, prevRecords, todayKey);
          const after = getDailySummary(active, nextRecords, todayKey);
          triggerCelebrationIfEnabled(true);
          if (after.totalDue > 0 && after.percentage === 100 && before.percentage < 100) {
            triggerHaptic('celebrate', hapticsOn);
            playSoftChime('celebrate', soundOn);
            fireDayCompletePulse();
            return;
          }
        }
        triggerHaptic('complete', hapticsOn);
        playSoftChime('complete', soundOn);
      } else {
        triggerHaptic('tap', hapticsOn);
        playSoftChime('tap', soundOn);
      }
    },
    [demoData, userState.data, isDemoMode, mutateActiveWorkspace, todayKey, triggerCelebrationIfEnabled, fireDayCompletePulse]
  );

  const updateEntryNote = useCallback(
    (habitId: string, dateKey: string, note: string) => {
      mutateActiveWorkspace((prev) => {
        const existingMap = prev.records[habitId] ?? {};
        const existing = existingMap[dateKey];
        return {
          ...prev,
          records: {
            ...prev.records,
            [habitId]: {
              ...existingMap,
              [dateKey]: {
                date: dateKey,
                value: existing?.value ?? 0,
                completed: existing?.completed ?? false,
                note: note.trim() ? note.slice(0, 500) : undefined,
                updatedAt: Date.now(),
              },
            },
          },
        };
      });
      showToast('Note saved', 'neutral');
    },
    [mutateActiveWorkspace, showToast]
  );

  const addCategory = useCallback(
    (name: string, color: string, icon: string): Category => {
      let created!: Category;
      mutateActiveWorkspace((prev) => {
        const maxOrder = prev.categories.reduce((m, c) => Math.max(m, c.order), -1);
        created = {
          id: makeId('cat'),
          name: name.trim(),
          color,
          icon,
          order: maxOrder + 1,
        };
        return {
          ...prev,
          categories: [...prev.categories, created],
        };
      });
      showToast(`Category "${name.trim()}" created`, 'emerald');
      return created;
    },
    [mutateActiveWorkspace, showToast]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Omit<Category, 'id'>>) => {
      mutateActiveWorkspace((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      showToast('Category updated', 'neutral');
    },
    [mutateActiveWorkspace, showToast]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      mutateActiveWorkspace((prev) => {
        if (prev.categories.length <= 1) {
          showToast('At least one category must remain.', 'amber');
          return prev;
        }
        const remaining = prev.categories.filter((c) => c.id !== id);
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          categories: remaining,
          habits: prev.habits.map((h) =>
            h.categoryId === id ? { ...h, categoryId: fallbackId } : h
          ),
        };
      });
      showToast('Category deleted', 'neutral');
    },
    [mutateActiveWorkspace, showToast]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const currentWs = isDemoMode ? demoData : userState.data;
      if (patch.themeMode && patch.themeMode !== currentWs.settings.themeMode) {
        triggerHaptic('tap', currentWs.settings.haptics ?? true);
        playSoftChime('tap', currentWs.settings.soundEffects ?? true);
      }
      mutateActiveWorkspace((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [demoData, userState.data, isDemoMode, mutateActiveWorkspace]
  );

  const importWorkspaceData = useCallback(
    (rawJson: string): { ok: boolean; error?: string; warnings: string[] } => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        return { ok: false, error: 'Invalid JSON syntax. Please check the file.', warnings: [] };
      }
      const validation = validateWorkspaceObject(parsed);
      if (!validation.ok || !validation.data) {
        return {
          ok: false,
          error: validation.error ?? 'Backup file format is invalid.',
          warnings: validation.warnings,
        };
      }
      // Always import into real user workspace and switch out of demo mode if needed
      setUserState({ data: validation.data, corrupted: false });
      setIsDemoMode(false);
      showToast(
        `Imported ${validation.data.habits.length} ${validation.data.habits.length === 1 ? 'habit' : 'habits'}`,
        'emerald'
      );
      return { ok: true, warnings: validation.warnings };
    },
    [showToast]
  );

  const resetUserWorkspace = useCallback(() => {
    setUserState({ data: createEmptyWorkspace(), corrupted: false });
    setIsDemoMode(false);
    showToast('Personal workspace cleared.', 'neutral');
  }, [showToast]);

  const loadAlgeriaPack = useCallback(
    (scope: 'both' | 'study' | 'lifestyle'): number => {
      let addedCount = 0;
      mutateActiveWorkspace((prev) => {
        // Ensure Algeria categories exist without duplicating IDs
        const existingCatIds = new Set(prev.categories.map((c) => c.id));
        const nextCategories = [...prev.categories];
        for (const cat of ALGERIA_CATEGORIES) {
          const needed =
            scope === 'both' ||
            (scope === 'study' && cat.id === 'cat-dz-study') ||
            (scope === 'lifestyle' && (cat.id === 'cat-dz-lifestyle' || cat.id === 'cat-dz-faith'));
          if (needed && !existingCatIds.has(cat.id)) {
            nextCategories.push({ ...cat });
          }
        }

        const templates =
          scope === 'study'
            ? ALGERIA_STUDY_TEMPLATES
            : scope === 'lifestyle'
            ? ALGERIA_LIFESTYLE_TEMPLATES
            : [...ALGERIA_STUDY_TEMPLATES, ...ALGERIA_LIFESTYLE_TEMPLATES];

        const existingNames = new Set(prev.habits.map((h) => h.name.trim().toLowerCase()));
        let maxOrder = prev.habits.reduce((m, h) => Math.max(m, h.order), -1);
        const nextHabits = [...prev.habits];

        for (const tpl of templates) {
          if (existingNames.has(tpl.name.trim().toLowerCase())) continue;
          maxOrder += 1;
          addedCount += 1;
          nextHabits.push({
            ...tpl,
            id: makeId('habit'),
            order: maxOrder,
            archived: false,
            paused: false,
            pausedRanges: [],
            createdAt: todayKey,
          });
        }

        const nextSchedule =
          scope !== 'lifestyle' && (!prev.schedule || prev.schedule.length === 0)
            ? DEFAULT_ALGERIA_SCHEDULE.map((s) => ({ ...s }))
            : prev.schedule ?? [];

        return {
          ...prev,
          categories: nextCategories,
          habits: nextHabits,
          schedule: nextSchedule,
          settings: {
            ...prev.settings,
            weekStartsOn: 0, // Algerian week starts Dimanche (Sunday)
          },
        };
      });

      if (addedCount > 0) {
        showToast(
          `Added ${addedCount} modifiable ${scope === 'study' ? 'study' : scope === 'lifestyle' ? 'lifestyle' : 'study & lifestyle'} habits`,
          'emerald'
        );
      } else {
        showToast('All habits from this pack are already in your workspace.', 'blue');
      }
      return addedCount;
    },
    [mutateActiveWorkspace, showToast, todayKey]
  );

  const addSchoolSession = useCallback(
    (session: Omit<SchoolSession, 'id'>) => {
      mutateActiveWorkspace((prev) => ({
        ...prev,
        schedule: [...(prev.schedule ?? []), { ...session, id: makeId('cls') }],
      }));
      showToast(`Added "${session.subject}" to timetable`, 'emerald');
    },
    [mutateActiveWorkspace, showToast]
  );

  const updateSchoolSession = useCallback(
    (id: string, patch: Partial<Omit<SchoolSession, 'id'>>) => {
      mutateActiveWorkspace((prev) => ({
        ...prev,
        schedule: (prev.schedule ?? []).map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      showToast('Class updated', 'neutral');
    },
    [mutateActiveWorkspace, showToast]
  );

  const deleteSchoolSession = useCallback(
    (id: string) => {
      mutateActiveWorkspace((prev) => ({
        ...prev,
        schedule: (prev.schedule ?? []).filter((s) => s.id !== id),
      }));
      showToast('Class removed from timetable', 'neutral');
    },
    [mutateActiveWorkspace, showToast]
  );

  const resetDefaultAlgeriaSchedule = useCallback(() => {
    mutateActiveWorkspace((prev) => ({
      ...prev,
      schedule: DEFAULT_ALGERIA_SCHEDULE.map((s) => ({ ...s })),
      settings: { ...prev.settings, weekStartsOn: 0 },
    }));
    showToast('Loaded your Dimanche → Jeudi timetable', 'blue');
  }, [mutateActiveWorkspace, showToast]);

  const saveRecapNote = useCallback(
    (windowKey: string, note: Omit<RecapNote, 'windowKey' | 'updatedAt'>) => {
      mutateActiveWorkspace((prev) => ({
        ...prev,
        recapNotes: {
          ...(prev.recapNotes ?? {}),
          [windowKey]: {
            windowKey,
            ...note,
            updatedAt: Date.now(),
          },
        },
      }));
      showToast('9-day reflection saved', 'emerald');
    },
    [mutateActiveWorkspace, showToast]
  );

  const value = useMemo<HabitContextValue>(
    () => ({
      workspace,
      todayKey,
      isDemoMode,
      storageCorrupted: !isDemoMode && userState.corrupted,
      storageError: !isDemoMode ? userState.errorMessage : undefined,
      isHydrating,
      activeRoute,
      setActiveRoute,
      toast,
      showToast,
      dismissToast,
      celebrationPulse,
      dayCompletePulse,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      clearStorageCorruptionNotice,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleArchiveHabit,
      togglePauseHabit,
      reorderHabits,
      toggleHabitCompletion,
      setHabitProgress,
      incrementHabitProgress,
      updateEntryNote,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      importWorkspaceData,
      resetUserWorkspace,
      loadAlgeriaPack,
      addSchoolSession,
      updateSchoolSession,
      deleteSchoolSession,
      resetDefaultAlgeriaSchedule,
      saveRecapNote,
    }),
    [
      workspace,
      todayKey,
      isDemoMode,
      userState.corrupted,
      userState.errorMessage,
      isHydrating,
      activeRoute,
      toast,
      showToast,
      dismissToast,
      celebrationPulse,
      dayCompletePulse,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      clearStorageCorruptionNotice,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleArchiveHabit,
      togglePauseHabit,
      reorderHabits,
      toggleHabitCompletion,
      setHabitProgress,
      incrementHabitProgress,
      updateEntryNote,
      addCategory,
      updateCategory,
      deleteCategory,
      updateSettings,
      importWorkspaceData,
      resetUserWorkspace,
      loadAlgeriaPack,
      addSchoolSession,
      updateSchoolSession,
      deleteSchoolSession,
      resetDefaultAlgeriaSchedule,
      saveRecapNote,
    ]
  );

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
}

export function useHabits(): HabitContextValue {
  const ctx = useContext(HabitContext);
  if (!ctx) {
    throw new Error('useHabits must be used inside HabitProvider');
  }
  return ctx;
}
