import {
  getDateRangeKeys,
  getMonthCalendarCells,
  getTodayKey,
  getWeekdayIndex,
  getWeekDateKeys,
  isFutureDateKey,
  shiftDateKey,
} from './dateUtils.js';

export function getDaysForScheduleType(scheduleType, customDays = []) {
  switch (scheduleType) {
    case 'everyday':
      return [0, 1, 2, 3, 4, 5, 6];
    case 'weekdays':
      return [1, 2, 3, 4, 5];
    case 'weekends':
      return [0, 6];
    case 'custom':
      return [...new Set(customDays)].sort((a, b) => a - b);
    default:
      return [0, 1, 2, 3, 4, 5, 6];
  }
}

export function formatScheduleLabel(habit) {
  if (!habit) return '';
  if (habit.scheduleType === 'everyday') return 'Every day';
  if (habit.scheduleType === 'weekdays') return 'Weekdays';
  if (habit.scheduleType === 'weekends') return 'Weekends';
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => habit.daysOfWeek?.includes(d));
  if (ordered.length === 7) return 'Every day';
  if (ordered.length === 0) return 'No days selected';
  return ordered.map((d) => dayNames[d]).join(', ');
}

export function isHabitScheduledForDate(habit, dateKey) {
  if (!habit) return false;
  if (habit.createdAt && dateKey < habit.createdAt) return false;
  if (habit.deletedAt && habit.deletedAt <= dateKey) return false;
  const weekday = getWeekdayIndex(dateKey);
  const days = Array.isArray(habit.daysOfWeek) ? habit.daysOfWeek : [];
  return days.includes(weekday);
}

/**
 * Ensures every past date (from earliest habit creation up to yesterday) has a frozen snapshot
 * so future edits or deletions of habits cannot rewrite historical completion records.
 */
export function freezePastHabitSnapshots(habits, habitSnapshots, habitCompletions, todayKey = getTodayKey()) {
  const yesterdayKey = shiftDateKey(todayKey, -1);
  if (!habits.length) return habitSnapshots;

  const createdDates = habits.map((h) => h.createdAt).filter(Boolean).sort();
  if (!createdDates.length) return habitSnapshots;

  const earliestDate = createdDates[0];
  if (earliestDate > yesterdayKey) return habitSnapshots;

  // Guard against unreasonably huge date spans from corrupted imports (cap at 3 years)
  const minScanStart = shiftDateKey(todayKey, -1095);
  const scanStart = earliestDate < minScanStart ? minScanStart : earliestDate;

  const datesToCheck = getDateRangeKeys(scanStart, yesterdayKey);
  let mutated = false;
  const nextSnapshots = { ...habitSnapshots };

  for (const dateKey of datesToCheck) {
    if (nextSnapshots[dateKey]) continue;

    const scheduled = habits
      .filter((h) => isHabitScheduledForDate(h, dateKey))
      .map((h) => ({
        id: h.id,
        name: h.name,
        category: h.category || '',
      }));

    const completedIds = habitCompletions[dateKey] || [];
    for (const cid of completedIds) {
      if (!scheduled.some((item) => item.id === cid)) {
        const match = habits.find((h) => h.id === cid);
        if (match) {
          scheduled.push({ id: match.id, name: match.name, category: match.category || '' });
        }
      }
    }

    nextSnapshots[dateKey] = scheduled;
    mutated = true;
  }

  return mutated ? nextSnapshots : habitSnapshots;
}

/**
 * Updates today's snapshot to match today's currently active scheduled habits.
 */
export function syncTodayHabitSnapshot(habits, habitSnapshots, todayKey = getTodayKey()) {
  const todayScheduled = habits
    .filter((h) => !h.deletedAt && isHabitScheduledForDate(h, todayKey))
    .map((h) => ({
      id: h.id,
      name: h.name,
      category: h.category || '',
    }));

  const current = habitSnapshots[todayKey] || [];
  const sameLength = current.length === todayScheduled.length;
  const isIdentical =
    sameLength &&
    current.every(
      (item, idx) =>
        item.id === todayScheduled[idx].id &&
        item.name === todayScheduled[idx].name &&
        item.category === todayScheduled[idx].category
    );

  if (isIdentical) return habitSnapshots;

  return {
    ...habitSnapshots,
    [todayKey]: todayScheduled,
  };
}

/**
 * Computes the complete summary for a single calendar date (YYYY-MM-DD).
 *
 * Formula:
 * Daily completion percentage =
 *   (Completed applicable habits + Completed tasks) / (Scheduled habits + Tasks assigned to that date) * 100
 */
export function getDaySummary(
  dateKey,
  { habits = [], habitSnapshots = {}, habitCompletions = {}, tasks = [], journalEntries = {} },
  todayKey = getTodayKey()
) {
  const isFuture = isFutureDateKey(dateKey, todayKey);
  const isToday = dateKey === todayKey;

  let scheduledHabits = [];
  if (isToday) {
    scheduledHabits = habits
      .filter((h) => !h.deletedAt && isHabitScheduledForDate(h, dateKey))
      .map((h) => ({ id: h.id, name: h.name, category: h.category || '' }));
  } else if (!isFuture) {
    if (Array.isArray(habitSnapshots[dateKey])) {
      scheduledHabits = habitSnapshots[dateKey];
    } else {
      scheduledHabits = habits
        .filter((h) => isHabitScheduledForDate(h, dateKey))
        .map((h) => ({ id: h.id, name: h.name, category: h.category || '' }));
    }
  } else {
    // Future date: expose preview list of active habits scheduled for that weekday without marking missed
    scheduledHabits = habits
      .filter((h) => !h.deletedAt && isHabitScheduledForDate(h, dateKey))
      .map((h) => ({ id: h.id, name: h.name, category: h.category || '' }));
  }

  const completedIdsSet = new Set(habitCompletions[dateKey] || []);
  const scheduledHabitIdSet = new Set(scheduledHabits.map((h) => h.id));

  // Only count completions belonging to habits applicable to this date
  const completedHabitsCount = [...completedIdsSet].filter((id) => scheduledHabitIdSet.has(id)).length;
  const scheduledHabitsCount = scheduledHabits.length;

  const dayTasks = tasks.filter((t) => t.dueDate === dateKey);
  const completedTasksCount = dayTasks.filter((t) => t.completed).length;
  const tasksCount = dayTasks.length;

  const totalApplicable = scheduledHabitsCount + tasksCount;
  const totalCompleted = completedHabitsCount + completedTasksCount;

  // Future dates are never counted as missed or assigned a completion score unless items exist and aren't future;
  // per spec: "Future dates must not be incorrectly presented as missed days."
  let percentage = null;
  if (!isFuture && totalApplicable > 0) {
    percentage = Math.round((totalCompleted / totalApplicable) * 100);
  }

  const hasJournal = Boolean(journalEntries[dateKey]?.content?.trim());

  return {
    dateKey,
    isFuture,
    isToday,
    scheduledHabits,
    scheduledHabitsCount,
    completedHabitsCount,
    completedHabitIds: completedIdsSet,
    dayTasks,
    tasksCount,
    completedTasksCount,
    totalApplicable,
    totalCompleted,
    percentage,
    hasJournal,
  };
}

/**
 * Returns 7 chronological day summaries for the week containing referenceDateKey.
 */
export function getWeeklyProgressData(referenceDateKey, state, todayKey = getTodayKey()) {
  const weekKeys = getWeekDateKeys(referenceDateKey);
  const shortDayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return weekKeys.map((dateKey) => {
    const summary = getDaySummary(dateKey, state, todayKey);
    const weekdayIdx = getWeekdayIndex(dateKey);
    const dayNum = Number(dateKey.slice(8, 10));

    return {
      dateKey,
      label: `${shortDayNames[weekdayIdx]} ${dayNum}`,
      shortDay: shortDayNames[weekdayIdx],
      percentage: summary.percentage ?? 0,
      hasData: !summary.isFuture && summary.totalApplicable > 0,
      isFuture: summary.isFuture,
      isToday: summary.isToday,
      totalCompleted: summary.totalCompleted,
      totalApplicable: summary.totalApplicable,
      completedHabitsCount: summary.completedHabitsCount,
      scheduledHabitsCount: summary.scheduledHabitsCount,
      completedTasksCount: summary.completedTasksCount,
      tasksCount: summary.tasksCount,
    };
  });
}

/**
 * Returns calendar cell data for all cells of the month containing monthDateKey.
 */
export function getMonthlyCalendarData(monthDateKey, state, todayKey = getTodayKey()) {
  const cells = getMonthCalendarCells(monthDateKey);
  return cells.map((dateKey) => {
    if (!dateKey) return null;
    const summary = getDaySummary(dateKey, state, todayKey);
    return {
      ...summary,
      dayNumber: Number(dateKey.slice(8, 10)),
    };
  });
}

/**
 * Computes aggregate statistics across all stored records or a specified day window.
 * @param {number|null} daysWindow - e.g. 7, 30, or null for all-time
 */
export function getOverallStatistics(state, daysWindow = null, todayKey = getTodayKey()) {
  const { habits = [], habitSnapshots = {}, habitCompletions = {}, tasks = [] } = state;

  const startLimitKey = daysWindow ? shiftDateKey(todayKey, -(daysWindow - 1)) : null;

  // Gather all dates up to todayKey that have snapshots, completions, or tasks
  const dateSet = new Set();
  Object.keys(habitSnapshots).forEach((d) => {
    if (d <= todayKey && (!startLimitKey || d >= startLimitKey)) dateSet.add(d);
  });
  Object.keys(habitCompletions).forEach((d) => {
    if (d <= todayKey && (!startLimitKey || d >= startLimitKey)) dateSet.add(d);
  });
  tasks.forEach((t) => {
    if (t.dueDate <= todayKey && (!startLimitKey || t.dueDate >= startLimitKey)) {
      dateSet.add(t.dueDate);
    }
  });
  dateSet.add(todayKey);

  let totalScheduledHabitOccurrences = 0;
  let totalCompletedHabitOccurrences = 0;

  const perHabitMap = new Map();
  // Seed active habits so even brand-new habits appear in per-habit breakdown
  habits.forEach((h) => {
    if (!h.deletedAt) {
      perHabitMap.set(h.id, {
        id: h.id,
        name: h.name,
        category: h.category || '',
        isArchived: false,
        scheduledCount: 0,
        completedCount: 0,
      });
    }
  });

  for (const dateKey of dateSet) {
    const summary = getDaySummary(dateKey, state, todayKey);
    totalScheduledHabitOccurrences += summary.scheduledHabitsCount;
    totalCompletedHabitOccurrences += summary.completedHabitsCount;

    for (const h of summary.scheduledHabits) {
      const existing = perHabitMap.get(h.id) || {
        id: h.id,
        name: h.name,
        category: h.category || '',
        isArchived: Boolean(habits.find((item) => item.id === h.id)?.deletedAt || !habits.some((item) => item.id === h.id)),
        scheduledCount: 0,
        completedCount: 0,
      };
      existing.scheduledCount += 1;
      if (summary.completedHabitIds.has(h.id)) {
        existing.completedCount += 1;
      }
      perHabitMap.set(h.id, existing);
    }
  }

  const habitConsistencyRate =
    totalScheduledHabitOccurrences > 0
      ? Math.round((totalCompletedHabitOccurrences / totalScheduledHabitOccurrences) * 100)
      : null;

  const perHabitStats = Array.from(perHabitMap.values())
    .map((item) => ({
      ...item,
      rate: item.scheduledCount > 0 ? Math.round((item.completedCount / item.scheduledCount) * 100) : null,
    }))
    .sort((a, b) => {
      if (a.isArchived !== b.isArchived) return a.isArchived ? 1 : -1;
      return (b.rate ?? -1) - (a.rate ?? -1);
    });

  // Task stats (filtered by window if selected, based on dueDate)
  const relevantTasks = tasks.filter((t) => {
    if (!startLimitKey) return true;
    return t.dueDate >= startLimitKey && t.dueDate <= todayKey;
  });

  const totalTasks = relevantTasks.length;
  const completedTasks = relevantTasks.filter((t) => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null;

  return {
    habitConsistencyRate,
    totalScheduledHabitOccurrences,
    totalCompletedHabitOccurrences,
    perHabitStats,
    totalTasks,
    completedTasks,
    pendingTasks,
    taskCompletionRate,
  };
}
