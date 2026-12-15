import { useMemo } from 'react';
import { useDaymark } from '../context/DaymarkContext';
import { getDaySummary } from '../utils/calculations';

export function useHabits() {
  const {
    habits,
    habitCompletions,
    habitSnapshots,
    tasks,
    journalEntries,
    todayKey,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
  } = useDaymark();

  const activeHabits = useMemo(() => habits.filter((h) => !h.deletedAt), [habits]);

  const todaySummary = useMemo(
    () =>
      getDaySummary(
        todayKey,
        { habits, habitSnapshots, habitCompletions, tasks, journalEntries },
        todayKey
      ),
    [todayKey, habits, habitSnapshots, habitCompletions, tasks, journalEntries]
  );

  return {
    habits,
    activeHabits,
    habitCompletions,
    habitSnapshots,
    todayHabits: todaySummary.scheduledHabits,
    todayCompletedIds: todaySummary.completedHabitIds,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
  };
}
