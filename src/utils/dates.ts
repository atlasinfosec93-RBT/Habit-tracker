const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Format a local Date object to YYYY-MM-DD without UTC timezone drift. */
export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Validate YYYY-MM-DD string. */
export function isValidDateKey(key: string): boolean {
  if (!DATE_KEY_REGEX.test(key)) return false;
  const parsed = parseDateKey(key);
  return formatDateKey(parsed) === key;
}

/** Parse a YYYY-MM-DD string into a local Date at midday to avoid DST edge issues. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/** Returns today's local YYYY-MM-DD date key. */
export function getTodayKey(now: Date = new Date()): string {
  return formatDateKey(now);
}

/** Add signed days to a YYYY-MM-DD key in local calendar time. */
export function addDays(key: string, delta: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + delta);
  return formatDateKey(dt);
}

/** Signed integer difference (b - a) in local calendar days. */
export function diffDays(a: string, b: string): number {
  const da = parseDateKey(a);
  const db = parseDateKey(b);
  const utcA = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const utcB = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

/** Get weekday index (0 = Sun .. 6 = Sat) for a local date key. */
export function getWeekday(key: string): number {
  return parseDateKey(key).getDay();
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** Get start of week key containing `dateKey`. */
export function getWeekStart(dateKey: string, weekStartsOn: 0 | 1 = 1): string {
  const dow = getWeekday(dateKey);
  const offset = (dow - weekStartsOn + 7) % 7;
  return addDays(dateKey, -offset);
}

/** Get 7 consecutive date keys for the week containing `dateKey`. */
export function getWeekDates(dateKey: string, weekStartsOn: 0 | 1 = 1): string[] {
  const start = getWeekStart(dateKey, weekStartsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Get all date keys in a given year/month (0-indexed month). */
export function getMonthDates(year: number, month: number): string[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) =>
    formatDateKey(new Date(year, month, i + 1, 12, 0, 0, 0))
  );
}

/**
 * Returns a padded 7-column calendar grid (35 or 42 cells) for year/month.
 */
export function getMonthCalendarGrid(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 1
): { dateKey: string; inCurrentMonth: boolean }[] {
  const firstOfMonth = formatDateKey(new Date(year, month, 1, 12, 0, 0, 0));
  const lastOfMonth = formatDateKey(new Date(year, month + 1, 0, 12, 0, 0, 0));
  const startGrid = getWeekStart(firstOfMonth, weekStartsOn);
  const totalDays = diffDays(startGrid, lastOfMonth) + 1;
  const cellCount = Math.ceil(totalDays / 7) * 7;

  return Array.from({ length: cellCount }, (_, i) => {
    const dk = addDays(startGrid, i);
    const parsed = parseDateKey(dk);
    return {
      dateKey: dk,
      inCurrentMonth: parsed.getFullYear() === year && parsed.getMonth() === month,
    };
  });
}

/** Returns trailing N days ending at `endKey` inclusive (oldest first). */
export function getTrailingDates(endKey: string, count: number): string[] {
  const start = addDays(endKey, -(count - 1));
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function getYearNumber(dateKey: string): number {
  return Number(dateKey.slice(0, 4));
}

export function formatReadableDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${WEEKDAY_LONG[dt.getDay()]}, ${MONTH_LONG[dt.getMonth()]} ${dt.getDate()}`;
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${MONTH_SHORT[dt.getMonth()]} ${dt.getDate()}`;
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTH_LONG[month]} ${year}`;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const dt = new Date(year, month + delta, 1, 12, 0, 0, 0);
  return { year: dt.getFullYear(), month: dt.getMonth() };
}
