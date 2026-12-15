import { useMemo } from 'react';
import { useDaymark } from '../context/DaymarkContext';
import { getFocusStatistics, getTaskFocusStats } from '../utils/pomodoroUtils';

export function usePomodoro() {
  const {
    pomodoroSettings,
    pomodoroSessions,
    pomodoroTimerState,
    liveRemainingSeconds,
    tasks,
    timeBlocks,
    todayKey,
    updatePomodoroSettings,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    skipTimerSession,
    setTimerMode,
    setTimerContext,
    launchFocusSession,
  } = useDaymark();

  const focusStats = useMemo(
    () => getFocusStatistics(pomodoroSessions, tasks, todayKey),
    [pomodoroSessions, tasks, todayKey]
  );

  const selectedTask = useMemo(() => {
    if (!pomodoroTimerState.linkedTaskId) return null;
    return tasks.find((t) => t.id === pomodoroTimerState.linkedTaskId) || null;
  }, [pomodoroTimerState.linkedTaskId, tasks]);

  const selectedTaskStats = useMemo(
    () => getTaskFocusStats(pomodoroTimerState.linkedTaskId, pomodoroSessions),
    [pomodoroTimerState.linkedTaskId, pomodoroSessions]
  );

  const selectedTimeBlock = useMemo(() => {
    if (!pomodoroTimerState.linkedTimeBlockId) return null;
    return timeBlocks.find((b) => b.id === pomodoroTimerState.linkedTimeBlockId) || null;
  }, [pomodoroTimerState.linkedTimeBlockId, timeBlocks]);

  return {
    settings: pomodoroSettings,
    sessions: pomodoroSessions,
    timerState: pomodoroTimerState,
    remainingSeconds: liveRemainingSeconds,
    focusStats,
    selectedTask,
    selectedTaskStats,
    selectedTimeBlock,
    todayKey,
    updateSettings: updatePomodoroSettings,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    skipTimerSession,
    setTimerMode,
    setTimerContext,
    launchFocusSession,
  };
}
