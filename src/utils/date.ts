import type { CalendarGridCell, MealType } from '@/types/models';

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const FULL_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const SINGLE_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const MON_FIRST_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const MON_FIRST_SINGLE_WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const FULL_MONTHS = [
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
 * Formats a YYYY-MM-DD date for Dashboard header (e.g., "Tuesday, 15 Dec").
 */
export function formatDashboardDate(dateStr: string): string {
  const d = parseDateISO(dateStr);
  const weekday = FULL_WEEKDAYS[d.getDay()];
  const month = SHORT_MONTHS[d.getMonth()];
  return `${weekday}, ${d.getDate()} ${month}`;
}

/**
 * Formats a YYYY-MM-DD date for the Diary selector pill (e.g., "Tue, 15 Dec 2026").
 */
export function formatDiaryPillDate(dateStr: string): string {
  const d = parseDateISO(dateStr);
  const weekday = SHORT_WEEKDAYS[d.getDay()];
  const month = SHORT_MONTHS[d.getMonth()];
  return `${weekday}, ${d.getDate()} ${month} ${d.getFullYear()}`;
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
 * Formats a human-readable subtitle for Diary date headers (e.g., "Tue, Dec 15" or "Dec 14, 2026").
 */
export function formatDateSubtitle(dateStr: string, todayISO = getTodayISO()): string {
  const d = parseDateISO(dateStr);
  const weekday = SHORT_WEEKDAYS[d.getDay()];
  const month = SHORT_MONTHS[d.getMonth()];
  const isRelativeDay =
    dateStr === todayISO ||
    dateStr === shiftDateISO(todayISO, -1) ||
    dateStr === shiftDateISO(todayISO, 1);

  if (isRelativeDay) {
    return `${weekday}, ${month} ${d.getDate()}`;
  }
  return `${month} ${d.getDate()}, ${d.getFullYear()}`;
}

/**
 * Formats a SQLite timestamp (`YYYY-MM-DD HH:MM:SS` UTC or ISO) into local `HH:MM`.
 */
export function formatEntryTime(createdAt: string): string {
  if (!createdAt) {
    return '';
  }
  const normalized = createdAt.includes('T')
    ? createdAt
    : `${createdAt.replace(' ', 'T')}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    const timePart = createdAt.split(' ')[1];
    return timePart ? timePart.slice(0, 5) : '';
  }
  return `${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`;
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
 * Returns the single-letter weekday label (`M`, `T`, `W`, `T`, `F`, `S`, `S`) for charts.
 */
export function getSingleWeekdayLetter(dateStr: string): string {
  const d = parseDateISO(dateStr);
  return SINGLE_WEEKDAYS[d.getDay()];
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

/**
 * Returns the 7 YYYY-MM-DD dates (Mon -> Sun) for the week containing `referenceDateISO`.
 */
export function getWeekDatesISO(referenceDateISO = getTodayISO()): string[] {
  const ref = parseDateISO(referenceDateISO);
  const mondayOffset = (ref.getDay() + 6) % 7;
  const monday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - mondayOffset);

  const dates: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    dates.push(formatDateISO(d));
  }
  return dates;
}

/**
 * Returns the rolling `count` YYYY-MM-DD dates ending on `endDateISO` (oldest -> newest).
 */
export function getRollingDatesISO(endDateISO = getTodayISO(), count = 7): string[] {
  const dates: string[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    dates.push(shiftDateISO(endDateISO, offset));
  }
  return dates;
}

/**
 * Returns the short weekday label (Sun..Sat) for a YYYY-MM-DD date string.
 */
export function getWeekdayShort(dateStr: string): string {
  const d = parseDateISO(dateStr);
  return SHORT_WEEKDAYS[d.getDay()];
}

/**
 * Returns the day-of-month number (1..31) for a YYYY-MM-DD date string.
 */
export function getDayNumber(dateStr: string): number {
  return parseDateISO(dateStr).getDate();
}

/**
 * Formats a YYYY-MM-DD date (or year/month) as "Month YYYY", e.g., "December 2026".
 */
export function getMonthYearLabel(dateStr: string): string {
  const d = parseDateISO(dateStr);
  return `${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Shifts a YYYY-MM-DD date string to the 1st of the month shifted by `deltaMonths`.
 */
export function shiftMonthISO(dateStr: string, deltaMonths: number): string {
  const d = parseDateISO(dateStr);
  const shifted = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1);
  return formatDateISO(shifted);
}

/**
 * Builds a Monday-first calendar grid (35 or 42 cells) for the month of `monthAnchorISO`.
 */
export function getMonthCalendarGrid(monthAnchorISO: string): CalendarGridCell[] {
  const anchor = parseDateISO(monthAnchorISO);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const leadingDays = (firstOfMonth.getDay() + 6) % 7;
  const totalDays = leadingDays + lastOfMonth.getDate();
  const cellCount = totalDays <= 35 ? 35 : 42;

  const grid: CalendarGridCell[] = [];
  for (let i = 0; i < cellCount; i += 1) {
    const dayOffset = i - leadingDays + 1;
    const cellDate = new Date(year, month, dayOffset);
    grid.push({
      dateISO: formatDateISO(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month && cellDate.getFullYear() === year,
    });
  }
  return grid;
}

export { MON_FIRST_SINGLE_WEEKDAYS, MON_FIRST_WEEKDAYS };
