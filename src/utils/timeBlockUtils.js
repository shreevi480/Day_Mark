import { isValidDateKey, isValidTimeString } from './storage.js';

export const TIMELINE_START_HOUR = 6; // 6:00 AM
export const TIMELINE_END_HOUR = 23; // 11:00 PM
export const TIMELINE_START_MINUTES = TIMELINE_START_HOUR * 60;
export const TIMELINE_END_MINUTES = TIMELINE_END_HOUR * 60;

export function timeStringToMinutes(timeStr) {
  if (!isValidTimeString(timeStr)) return 0;
  const [hh, mm] = timeStr.split(':').map(Number);
  return hh * 60 + mm;
}

export function minutesToTimeString(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTime12h(timeStr) {
  if (!isValidTimeString(timeStr)) return timeStr || '';
  const [hh, mm] = timeStr.split(':').map(Number);
  const period = hh >= 12 ? 'PM' : 'AM';
  const displayHour = hh % 12 === 0 ? 12 : hh % 12;
  return `${displayHour}:${String(mm).padStart(2, '0')} ${period}`;
}

export function formatDurationMinutes(minutes) {
  if (!minutes || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function getBlockDurationMinutes(block) {
  if (!block) return 0;
  return Math.max(0, timeStringToMinutes(block.endTime) - timeStringToMinutes(block.startTime));
}

/**
 * Validates a candidate time block against basic time rules and existing blocks on the same date.
 * Adjacent blocks (e.g., 09:00-10:00 and 10:00-11:00) are explicitly allowed.
 */
export function validateTimeBlock(candidate, existingBlocks = [], excludeBlockId = null) {
  if (!candidate.title || !candidate.title.trim()) {
    return { valid: false, message: 'Please enter an activity title.' };
  }
  if (!isValidDateKey(candidate.date)) {
    return { valid: false, message: 'Please choose a valid calendar date.' };
  }
  if (!isValidTimeString(candidate.startTime) || !isValidTimeString(candidate.endTime)) {
    return { valid: false, message: 'Please provide valid start and end times.' };
  }

  const startMin = timeStringToMinutes(candidate.startTime);
  const endMin = timeStringToMinutes(candidate.endTime);

  if (endMin <= startMin) {
    return { valid: false, message: 'End time must be later than start time.' };
  }

  const sameDateBlocks = existingBlocks.filter(
    (b) => b.date === candidate.date && b.id !== excludeBlockId
  );

  for (const existing of sameDateBlocks) {
    const exStart = timeStringToMinutes(existing.startTime);
    const exEnd = timeStringToMinutes(existing.endTime);
    // Strict overlap check: touching endpoints (start === exEnd or end === exStart) do NOT overlap
    if (startMin < exEnd && endMin > exStart) {
      return {
        valid: false,
        reason: 'conflict',
        conflictingBlock: existing,
        message: `Time conflict with "${existing.title}" (${formatTime12h(existing.startTime)} – ${formatTime12h(existing.endTime)}).`,
      };
    }
  }

  return { valid: true };
}

/**
 * Sums unique non-overlapping minutes for a list of blocks so overlapping anomalies are never double-counted.
 */
function sumMergedBlockMinutes(blocks) {
  if (!blocks.length) return 0;
  const intervals = blocks
    .map((b) => [timeStringToMinutes(b.startTime), timeStringToMinutes(b.endTime)])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);

  if (!intervals.length) return 0;

  let total = 0;
  let [curStart, curEnd] = intervals[0];
  for (let i = 1; i < intervals.length; i += 1) {
    const [s, e] = intervals[i];
    if (s <= curEnd) {
      curEnd = Math.max(curEnd, e);
    } else {
      total += curEnd - curStart;
      curStart = s;
      curEnd = e;
    }
  }
  total += curEnd - curStart;
  return total;
}

export function getBlocksForDate(timeBlocks, dateKey) {
  return timeBlocks
    .filter((b) => b.date === dateKey)
    .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));
}

export function computeDailyScheduleSummary(dayBlocks) {
  const nonSkipped = dayBlocks.filter((b) => b.status !== 'skipped');
  const completed = dayBlocks.filter((b) => b.status === 'completed');
  const planned = dayBlocks.filter((b) => b.status === 'planned');

  return {
    scheduledCount: dayBlocks.length,
    completedCount: completed.length,
    skippedCount: dayBlocks.filter((b) => b.status === 'skipped').length,
    remainingCount: planned.length,
    totalPlannedMinutes: sumMergedBlockMinutes(nonSkipped),
    totalCompletedMinutes: sumMergedBlockMinutes(completed),
    remainingPlannedMinutes: sumMergedBlockMinutes(planned),
  };
}

export function getCurrentMinutesOfDay(now = new Date()) {
  return now.getHours() * 60 + now.getMinutes();
}

export function isBlockCurrentlyActive(block, todayKey, now = new Date()) {
  if (!block || block.date !== todayKey || block.status !== 'planned') return false;
  const currentMin = getCurrentMinutesOfDay(now);
  const startMin = timeStringToMinutes(block.startTime);
  const endMin = timeStringToMinutes(block.endTime);
  return currentMin >= startMin && currentMin < endMin;
}
