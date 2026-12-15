import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  format,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

export const DATE_KEY_FORMAT = 'yyyy-MM-dd';

/**
 * Returns today's local calendar date as YYYY-MM-DD.
 * Uses local calendar date exclusively to avoid UTC offset shifts.
 */
export function getTodayKey() {
  return format(new Date(), DATE_KEY_FORMAT);
}

/**
 * Parses a YYYY-MM-DD key into a local Date at midnight.
 */
export function parseDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return new Date();
  }
  const parsed = parse(dateKey, DATE_KEY_FORMAT, new Date());
  return isValid(parsed) ? parsed : new Date();
}

/**
 * Formats a Date object as local YYYY-MM-DD.
 */
export function formatDateKey(date) {
  return format(date, DATE_KEY_FORMAT);
}

/**
 * Returns local weekday index (0 = Sunday .. 6 = Saturday).
 */
export function getWeekdayIndex(dateKey) {
  return parseDateKey(dateKey).getDay();
}

/**
 * Shifts a YYYY-MM-DD date key by a signed number of days.
 */
export function shiftDateKey(dateKey, days) {
  return formatDateKey(addDays(parseDateKey(dateKey), days));
}

/**
 * Shifts a YYYY-MM-DD date key by a signed number of weeks.
 */
export function shiftWeekKey(dateKey, weeks) {
  return formatDateKey(addWeeks(parseDateKey(dateKey), weeks));
}

/**
 * Shifts a month Date (or dateKey) by a signed number of months, returning a YYYY-MM-DD key for the 1st of that month.
 */
export function shiftMonthKey(dateKey, months) {
  const firstOfMonth = startOfMonth(parseDateKey(dateKey));
  return formatDateKey(addMonths(firstOfMonth, months));
}

/**
 * Returns true if dateKey is strictly in the future relative to todayKey.
 */
export function isFutureDateKey(dateKey, todayKey = getTodayKey()) {
  return dateKey > todayKey;
}

/**
 * Returns true if dateKey is strictly in the past relative to todayKey.
 */
export function isPastDateKey(dateKey, todayKey = getTodayKey()) {
  return dateKey < todayKey;
}

/**
 * Returns an array of YYYY-MM-DD keys from startKey to endKey inclusive.
 */
export function getDateRangeKeys(startKey, endKey) {
  if (startKey > endKey) return [];
  const keys = [];
  let cursor = parseDateKey(startKey);
  const limit = parseDateKey(endKey);
  while (formatDateKey(cursor) <= formatDateKey(limit)) {
    keys.push(formatDateKey(cursor));
    cursor = addDays(cursor, 1);
  }
  return keys;
}

/**
 * Returns the 7 chronological YYYY-MM-DD keys for the Monday-Sunday week containing referenceDateKey.
 */
export function getWeekDateKeys(referenceDateKey) {
  const weekStart = startOfWeek(parseDateKey(referenceDateKey), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, idx) => formatDateKey(addDays(weekStart, idx)));
}

/**
 * Returns calendar grid cells for a given month (YYYY-MM-DD key).
 * Grid starts on Monday and pads leading/trailing cells with null so days align in a 7-column conventional calendar.
 */
export function getMonthCalendarCells(monthDateKey) {
  const firstDay = startOfMonth(parseDateKey(monthDateKey));
  const lastDay = endOfMonth(firstDay);
  const startDayOfWeek = firstDay.getDay(); // 0=Sun..6=Sat
  const leadingEmptyCount = (startDayOfWeek + 6) % 7; // Monday=0..Sunday=6

  const cells = [];
  for (let i = 0; i < leadingEmptyCount; i += 1) {
    cells.push(null);
  }

  let cursor = firstDay;
  while (formatDateKey(cursor) <= formatDateKey(lastDay)) {
    cells.push(formatDateKey(cursor));
    cursor = addDays(cursor, 1);
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

/**
 * Formats YYYY-MM-DD into a human-friendly editorial display string.
 */
export function formatDisplayDate(dateKey, pattern = 'EEEE, MMMM d, yyyy') {
  return format(parseDateKey(dateKey), pattern);
}

export function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const WEEKDAY_OPTIONS = [
  { index: 1, short: 'Mon', label: 'Monday' },
  { index: 2, short: 'Tue', label: 'Tuesday' },
  { index: 3, short: 'Wed', label: 'Wednesday' },
  { index: 4, short: 'Thu', label: 'Thursday' },
  { index: 5, short: 'Fri', label: 'Friday' },
  { index: 6, short: 'Sat', label: 'Saturday' },
  { index: 0, short: 'Sun', label: 'Sunday' },
];

export const CALENDAR_WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
