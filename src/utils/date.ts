import type { MealType } from '@/types/models';

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const SHORT_MONTHS = [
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

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Formats a Date in local time as YYYY-MM-DD (avoiding UTC midnight shift bugs).
 */
export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local-midnight Date object.
 */
export function parseDateISO(dateStr: string): Date {
  const parts = dateStr.split('-');
  if (parts.length !== 3) {
    return new Date();
  }
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return new Date();
  }
  return new Date(year, month - 1, day);
}

/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getTodayISO(): string {
  return formatDateISO(new Date());
}

/**
 * Shifts a YYYY-MM-DD date string by deltaDays using local calendar arithmetic.
 */
export function shiftDateISO(dateStr: string, deltaDays: number): string {
  const d = parseDateISO(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return formatDateISO(d);
}

/**
 * Formats a YYYY-MM-DD date for Diary headers (Today / Yesterday / Tomorrow / Mon, Dec 15).
 */
export function formatDisplayDate(dateStr: string, todayISO = getTodayISO()): string {
  if (dateStr === todayISO) {
    return 'Today';
  }
  if (dateStr === shiftDateISO(todayISO, -1)) {
    return 'Yesterday';
  }
  if (dateStr === shiftDateISO(todayISO, 1)) {
    return 'Tomorrow';
  }
  const d = parseDateISO(dateStr);
  const weekday = SHORT_WEEKDAYS[d.getDay()];
  const month = SHORT_MONTHS[d.getMonth()];
  return `${weekday}, ${month} ${d.getDate()}`;
}

/**
 * Formats a YYYY-MM-DD string into a compact chart label like "12/15".
 */
export function formatShortChartDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) {
    return dateStr;
  }
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

/**
 * Counts consecutive logged days ending on today or yesterday.
 */
export function calculateStreak(
  loggedDatesISO: ReadonlyArray<string>,
  todayISO = getTodayISO()
): number {
  if (loggedDatesISO.length === 0) {
    return 0;
  }

  const dateSet = new Set(loggedDatesISO);
  const yesterdayISO = shiftDateISO(todayISO, -1);

  let cursor: string | null = null;
  if (dateSet.has(todayISO)) {
    cursor = todayISO;
  } else if (dateSet.has(yesterdayISO)) {
    cursor = yesterdayISO;
  }

  if (!cursor) {
    return 0;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = shiftDateISO(cursor, -1);
  }
  return streak;
}

/**
 * Picks a sensible default meal category based on local hour of day.
 */
export function getDefaultMealTypeForHour(hour = new Date().getHours()): MealType {
  if (hour < 11) {
    return 'breakfast';
  }
  if (hour < 16) {
    return 'lunch';
  }
  if (hour < 21) {
    return 'evening';
  }
  return 'snacks';
}
