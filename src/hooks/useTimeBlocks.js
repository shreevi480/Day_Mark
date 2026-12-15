import { useMemo } from 'react';
import { useDaymark } from '../context/DaymarkContext';
import { computeDailyScheduleSummary, getBlocksForDate } from '../utils/timeBlockUtils';

export function useTimeBlocks(dateKey) {
  const {
    timeBlocks,
    allBlockCategories,
    tasks,
    pomodoroSessions,
    todayKey,
    addTimeBlock,
    updateTimeBlock,
    setTimeBlockStatus,
    deleteTimeBlock,
    addCustomBlockCategory,
    launchFocusSession,
  } = useDaymark();

  const targetDate = dateKey || todayKey;

  const dayBlocks = useMemo(
    () => getBlocksForDate(timeBlocks, targetDate),
    [timeBlocks, targetDate]
  );

  const summary = useMemo(() => computeDailyScheduleSummary(dayBlocks), [dayBlocks]);

  return {
    timeBlocks,
    dayBlocks,
    summary,
    allBlockCategories,
    tasks,
    pomodoroSessions,
    todayKey,
    addTimeBlock,
    updateTimeBlock,
    setTimeBlockStatus,
    deleteTimeBlock,
    addCustomBlockCategory,
    launchFocusSession,
  };
}
