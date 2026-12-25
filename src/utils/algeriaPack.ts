import type { Category, Habit, SchoolSession } from '../types/habit';

export const ALGERIA_CATEGORY_IDS = {
  study: 'cat-dz-study',
  lifestyle: 'cat-dz-lifestyle',
  faith: 'cat-dz-faith',
} as const;

export const ALGERIA_CATEGORIES: Category[] = [
  {
    id: ALGERIA_CATEGORY_IDS.study,
    name: 'Study (School)',
    color: '#3B82F6',
    icon: 'book',
    order: 10,
  },
  {
    id: ALGERIA_CATEGORY_IDS.lifestyle,
    name: 'Everyday Life',
    color: '#10B981',
    icon: 'sun',
    order: 11,
  },
  {
    id: ALGERIA_CATEGORY_IDS.faith,
    name: 'Faith & Calm',
    color: '#818CF8',
    icon: 'sparkles',
    order: 12,
  },
];

/**
 * Exact handwritten school timetable (Dimanche → Jeudi):
 * - Dimanche: 08-10 Français, 10-12 Arabe, 13-14 Tamazight, 14-15 Espagnol, 15-16 Philosophy, 16-17 Math
 * - Lundi:    08-10 Anglais, 10-12 Espagnol, 13-14 Français, 14-15 Histoire/Géo, 15-16 Philosophy, 16-17 Math
 * - Mardi:    08-09 Histoire/Géo, 09-11 Arabe, 11-12 Tamazight (afternoon free)
 * - Mercredi: 08-10 Espagnol, 10-11 Anglais, 11-12 Science Islamique, 13-15 Sport
 * - Jeudi:    08-09 Tamazight, 09-10 Arabe, 10-11 Philosophy, 11-12 Français, 13-14 Science Islamique, 14-15 Anglais, 15-16 Histoire/Géo
 */
export const DEFAULT_ALGERIA_SCHEDULE: SchoolSession[] = [
  // Dimanche (0)
  { id: 'dz-sun-1', dayOfWeek: 0, startTime: '08:00', endTime: '10:00', subject: 'Français', color: '#FB923C', note: '2h double period' },
  { id: 'dz-sun-2', dayOfWeek: 0, startTime: '10:00', endTime: '12:00', subject: 'Arabe', color: '#F59E0B', note: '2h double period' },
  { id: 'dz-sun-3', dayOfWeek: 0, startTime: '13:00', endTime: '14:00', subject: 'Tamazight', color: '#14B8A6' },
  { id: 'dz-sun-4', dayOfWeek: 0, startTime: '14:00', endTime: '15:00', subject: 'Espagnol', color: '#F43F5E' },
  { id: 'dz-sun-5', dayOfWeek: 0, startTime: '15:00', endTime: '16:00', subject: 'Philosophy', color: '#A78BFA' },
  { id: 'dz-sun-6', dayOfWeek: 0, startTime: '16:00', endTime: '17:00', subject: 'Math', color: '#3B82F6' },

  // Lundi (1)
  { id: 'dz-mon-1', dayOfWeek: 1, startTime: '08:00', endTime: '10:00', subject: 'Anglais', color: '#60A5FA', note: '2h double period' },
  { id: 'dz-mon-2', dayOfWeek: 1, startTime: '10:00', endTime: '12:00', subject: 'Espagnol', color: '#F43F5E', note: '2h double period' },
  { id: 'dz-mon-3', dayOfWeek: 1, startTime: '13:00', endTime: '14:00', subject: 'Français', color: '#FB923C' },
  { id: 'dz-mon-4', dayOfWeek: 1, startTime: '14:00', endTime: '15:00', subject: 'Histoire / Géo', color: '#10B981' },
  { id: 'dz-mon-5', dayOfWeek: 1, startTime: '15:00', endTime: '16:00', subject: 'Philosophy', color: '#A78BFA' },
  { id: 'dz-mon-6', dayOfWeek: 1, startTime: '16:00', endTime: '17:00', subject: 'Math', color: '#3B82F6' },

  // Mardi (2) — free afternoon after 12:00!
  { id: 'dz-tue-1', dayOfWeek: 2, startTime: '08:00', endTime: '09:00', subject: 'Histoire / Géo', color: '#10B981' },
  { id: 'dz-tue-2', dayOfWeek: 2, startTime: '09:00', endTime: '11:00', subject: 'Arabe', color: '#F59E0B', note: '2h double period' },
  { id: 'dz-tue-3', dayOfWeek: 2, startTime: '11:00', endTime: '12:00', subject: 'Tamazight', color: '#14B8A6' },

  // Mercredi (3)
  { id: 'dz-wed-1', dayOfWeek: 3, startTime: '08:00', endTime: '10:00', subject: 'Espagnol', color: '#F43F5E', note: '2h double period' },
  { id: 'dz-wed-2', dayOfWeek: 3, startTime: '10:00', endTime: '11:00', subject: 'Anglais', color: '#60A5FA' },
  { id: 'dz-wed-3', dayOfWeek: 3, startTime: '11:00', endTime: '12:00', subject: 'Science Islamique', color: '#818CF8' },
  { id: 'dz-wed-4', dayOfWeek: 3, startTime: '13:00', endTime: '15:00', subject: 'Sport', color: '#34D399', note: 'EPS · 2h session' },

  // Jeudi (4)
  { id: 'dz-thu-1', dayOfWeek: 4, startTime: '08:00', endTime: '09:00', subject: 'Tamazight', color: '#14B8A6' },
  { id: 'dz-thu-2', dayOfWeek: 4, startTime: '09:00', endTime: '10:00', subject: 'Arabe', color: '#F59E0B' },
  { id: 'dz-thu-3', dayOfWeek: 4, startTime: '10:00', endTime: '11:00', subject: 'Philosophy', color: '#A78BFA' },
  { id: 'dz-thu-4', dayOfWeek: 4, startTime: '11:00', endTime: '12:00', subject: 'Français', color: '#FB923C' },
  { id: 'dz-thu-5', dayOfWeek: 4, startTime: '13:00', endTime: '14:00', subject: 'Science Islamique', color: '#818CF8' },
  { id: 'dz-thu-6', dayOfWeek: 4, startTime: '14:00', endTime: '15:00', subject: 'Anglais', color: '#60A5FA' },
  { id: 'dz-thu-7', dayOfWeek: 4, startTime: '15:00', endTime: '16:00', subject: 'Histoire / Géo', color: '#10B981' },
];

export const SUBJECT_COLORS: Record<string, string> = {
  Français: '#FB923C',
  Arabe: '#F59E0B',
  Anglais: '#60A5FA',
  Espagnol: '#F43F5E',
  Tamazight: '#14B8A6',
  'Histoire / Géo': '#10B981',
  Philosophy: '#A78BFA',
  Math: '#3B82F6',
  'Science Islamique': '#818CF8',
  Sport: '#34D399',
};

export const SCHOOL_DAYS_DZ = [
  { dayOfWeek: 0, label: 'Dimanche', short: 'Sun', ar: 'الأحد' },
  { dayOfWeek: 1, label: 'Lundi', short: 'Mon', ar: 'الإثنين' },
  { dayOfWeek: 2, label: 'Mardi', short: 'Tue', ar: 'الثلاثاء' },
  { dayOfWeek: 3, label: 'Mercredi', short: 'Wed', ar: 'الأربعاء' },
  { dayOfWeek: 4, label: 'Jeudi', short: 'Thu', ar: 'الخميس' },
] as const;

export const SCHOOL_HOURS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
] as const;

export type StudyHabitTemplate = Omit<
  Habit,
  'id' | 'order' | 'archived' | 'paused' | 'pausedRanges' | 'createdAt'
>;

/**
 * Editable study habits synced directly to the handwritten Algerian school timetable.
 */
export const ALGERIA_STUDY_TEMPLATES: StudyHabitTemplate[] = [
  {
    name: 'Review Français',
    notes: 'Re-read class notes and summarize key grammar or text analysis.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'book',
    color: '#FB923C',
    type: 'duration',
    target: 40,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [0, 1, 4] },
  },
  {
    name: 'Review Arabe',
    notes: 'Literature notes, grammar rules, and short writing practice.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'pen',
    color: '#F59E0B',
    type: 'duration',
    target: 45,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [0, 2, 4] },
  },
  {
    name: 'Practice Espagnol',
    notes: 'Active vocabulary recall, conjugation drills, and reading.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'languages',
    color: '#F43F5E',
    type: 'duration',
    target: 40,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [0, 1, 3] },
  },
  {
    name: 'Review Anglais',
    notes: 'Reading comprehension, grammar points, and short paragraph.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'globe',
    color: '#60A5FA',
    type: 'duration',
    target: 35,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [1, 3, 4] },
  },
  {
    name: 'Tamazight Review',
    notes: 'Review lesson vocabulary, texts, and short exercises.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'book',
    color: '#14B8A6',
    type: 'duration',
    target: 30,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [0, 2, 4] },
  },
  {
    name: 'Histoire / Géo Recap',
    notes: 'Key dates, figures, maps, and concise flashcards.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'compass',
    color: '#10B981',
    type: 'duration',
    target: 40,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [1, 2, 4] },
  },
  {
    name: 'Philosophy Outline',
    notes: 'Arguments, quotes, and essay structure practice.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'brain',
    color: '#A78BFA',
    type: 'duration',
    target: 45,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [0, 1, 4] },
  },
  {
    name: 'Math Exercises',
    notes: 'Solve 3–5 practice problems without looking at the solution first.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'target',
    color: '#3B82F6',
    type: 'duration',
    target: 50,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [0, 1] },
  },
  {
    name: 'Science Islamique',
    notes: 'Memorization review, verses, and lesson key points.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'sparkles',
    color: '#818CF8',
    type: 'duration',
    target: 30,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [2, 3, 4] },
  },
  {
    name: 'Tuesday Afternoon Deep Study',
    notes: 'Use your free Mardi afternoon for catching up or exam exercises.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'timer',
    color: '#3B82F6',
    type: 'duration',
    target: 90,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [2] },
  },
  {
    name: 'Weekend Recap Session',
    notes: 'Friday/Saturday review of weakest subjects from the week.',
    categoryId: ALGERIA_CATEGORY_IDS.study,
    icon: 'zap',
    color: '#F59E0B',
    type: 'duration',
    target: 60,
    unit: 'min',
    schedule: { type: 'custom', daysOfWeek: [5, 6] },
  },
];

/**
 * Everyday life in Algeria lifestyle habits (all fully editable/modifiable).
 */
export const ALGERIA_LIFESTYLE_TEMPLATES: StudyHabitTemplate[] = [
  {
    name: 'Dua Before Study',
    notes: 'Rabbi zidni ilma — start study sessions with focus and calm.',
    categoryId: ALGERIA_CATEGORY_IDS.faith,
    icon: 'sparkles',
    color: '#818CF8',
    type: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
  },
  {
    name: 'Five Daily Prayers',
    notes: 'Fajr, Dhuhr, Asr, Maghrib, and Isha on time.',
    categoryId: ALGERIA_CATEGORY_IDS.faith,
    icon: 'sun',
    color: '#6366F1',
    type: 'quantity',
    target: 5,
    unit: 'prayers',
    schedule: { type: 'daily' },
  },
  {
    name: 'Quran Reading',
    notes: 'Read a calm couple of pages daily after prayer or before sleep.',
    categoryId: ALGERIA_CATEGORY_IDS.faith,
    icon: 'book',
    color: '#A78BFA',
    type: 'quantity',
    target: 2,
    unit: 'pages',
    schedule: { type: 'daily' },
  },
  {
    name: 'Drink Water',
    notes: 'Keep a water bottle beside your desk through school and study.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'droplets',
    color: '#3B82F6',
    type: 'quantity',
    target: 8,
    unit: 'glasses',
    schedule: { type: 'daily' },
  },
  {
    name: 'Outdoor Walk / Movement',
    notes: 'Fresh air walk or light stretching after classes or Asr.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'footprints',
    color: '#10B981',
    type: 'duration',
    target: 25,
    unit: 'min',
    schedule: { type: 'daily' },
  },
  {
    name: 'Pack Bag & Plan Tomorrow',
    notes: 'Check tomorrow’s timetable before bed so mornings stay smooth.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'check',
    color: '#14B8A6',
    type: 'boolean',
    target: 1,
    schedule: { type: 'custom', daysOfWeek: [0, 1, 2, 3, 6] },
  },
  {
    name: 'Screen-Free Tea Break',
    notes: 'Short mint tea or coffee pause with zero phone scrolling.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'coffee',
    color: '#F59E0B',
    type: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
  },
  {
    name: 'Family Time',
    notes: 'Sit and talk with family without distractions during dinner.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'heart',
    color: '#F43F5E',
    type: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
  },
  {
    name: 'Tidy Desk & Room',
    notes: '5-minute reset before closing your books for the night.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'leaf',
    color: '#34D399',
    type: 'boolean',
    target: 1,
    schedule: { type: 'daily' },
  },
  {
    name: 'Sleep Before 11:00 PM',
    notes: 'Rest well before 08:00 AM school days.',
    categoryId: ALGERIA_CATEGORY_IDS.lifestyle,
    icon: 'moon',
    color: '#60A5FA',
    type: 'boolean',
    target: 1,
    schedule: { type: 'custom', daysOfWeek: [0, 1, 2, 3, 6] },
  },
];

export function isStudyHabit(habit: Habit, categoryIds: Set<string>): boolean {
  if (categoryIds.has(habit.categoryId)) return true;
  if (habit.categoryId === ALGERIA_CATEGORY_IDS.study) return true;
  return false;
}
