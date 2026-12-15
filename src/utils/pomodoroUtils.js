import { formatDateKey, getTodayKey, getWeekDateKeys } from './dateUtils.js';

export function getModeDurationSeconds(mode, settings) {
  if (mode === 'shortBreak') return (settings.shortBreakMinutes || 5) * 60;
  if (mode === 'longBreak') return (settings.longBreakMinutes || 15) * 60;
  return (settings.focusMinutes || 25) * 60;
}

export function getModeLabel(mode) {
  if (mode === 'shortBreak') return 'Short Break';
  if (mode === 'longBreak') return 'Long Break';
  return 'Focus Session';
}

export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Pure transition helper when a timer completes (either live or recovered after expiry).
 * Guarantees at most one session record per unique sessionId and computes the next mode cleanly.
 */
export function resolveCompletedTimerTransition({
  timerState,
  settings,
  existingSessions = [],
  tasks = [],
  timeBlocks = [],
  nowMs = Date.now(),
}) {
  if (timerState.status !== 'running' || !timerState.targetEndMs || nowMs < timerState.targetEndMs) {
    return null;
  }

  let newSession = null;
  let nextCompletedInCycle = timerState.completedFocusInCycle || 0;
  let nextMode = 'focus';
  const sessionId = timerState.sessionId;

  const alreadyRecorded =
    !sessionId ||
    timerState.recordedSessionId === sessionId ||
    existingSessions.some((s) => s.id === sessionId);

  if (timerState.mode === 'focus') {
    if (!alreadyRecorded) {
      const linkedTask = timerState.linkedTaskId
        ? tasks.find((t) => t.id === timerState.linkedTaskId)
        : null;
      const linkedBlock = timerState.linkedTimeBlockId
        ? timeBlocks.find((b) => b.id === timerState.linkedTimeBlockId)
        : null;

      const finishedDate = formatDateKey(new Date(timerState.targetEndMs));

      newSession = {
        id: sessionId,
        date: finishedDate,
        completedAt: new Date(timerState.targetEndMs).toISOString(),
        durationMinutes: Math.max(1, Math.round((timerState.durationSeconds || 1500) / 60)),
        mode: 'focus',
        taskId: timerState.linkedTaskId || null,
        taskTitleSnapshot: linkedTask?.title || '',
        timeBlockId: timerState.linkedTimeBlockId || null,
        timeBlockTitleSnapshot: linkedBlock?.title || timerState.linkedTimeBlockTitle || '',
      };
    }

    nextCompletedInCycle += 1;
    if (settings.longBreaksEnabled && nextCompletedInCycle >= settings.longBreakInterval) {
      nextMode = 'longBreak';
    } else {
      nextMode = 'shortBreak';
    }
  } else {
    // Leaving shortBreak or longBreak returns to focus
    if (timerState.mode === 'longBreak') {
      nextCompletedInCycle = 0;
    }
    nextMode = 'focus';
  }

  const nextDurationSeconds = getModeDurationSeconds(nextMode, settings);
  const expiredRecently = nowMs - timerState.targetEndMs <= 15000;
  const shouldAutoStart = Boolean(settings.autoTransition) && expiredRecently;

  const nextTimerState = {
    ...timerState,
    mode: nextMode,
    status: shouldAutoStart ? 'running' : 'idle',
    durationSeconds: nextDurationSeconds,
    remainingSeconds: nextDurationSeconds,
    targetEndMs: shouldAutoStart ? nowMs + nextDurationSeconds * 1000 : null,
    completedFocusInCycle: nextCompletedInCycle,
    sessionId: shouldAutoStart ? `${sessionId || 'pom'}_next_${nowMs}` : null,
    recordedSessionId: sessionId || timerState.recordedSessionId,
  };

  return {
    completedMode: timerState.mode,
    newSession,
    nextTimerState,
    autoStarted: shouldAutoStart,
    expiredWhileAway: !expiredRecently,
  };
}

export function getFocusStatistics(sessions = [], tasks = [], todayKey = getTodayKey()) {
  const weekKeys = new Set(getWeekDateKeys(todayKey));

  let todaySessions = 0;
  let todayMinutes = 0;
  let weekSessions = 0;
  let weekMinutes = 0;

  const taskTotals = new Map();

  for (const s of sessions) {
    if (s.date === todayKey) {
      todaySessions += 1;
      todayMinutes += s.durationMinutes;
    }
    if (weekKeys.has(s.date)) {
      weekSessions += 1;
      weekMinutes += s.durationMinutes;
    }
    if (s.taskId) {
      const liveTask = tasks.find((t) => t.id === s.taskId);
      const current = taskTotals.get(s.taskId) || {
        taskId: s.taskId,
        title: liveTask?.title || s.taskTitleSnapshot || 'Deleted task',
        isDeleted: !liveTask,
        totalMinutes: 0,
        sessionCount: 0,
      };
      current.totalMinutes += s.durationMinutes;
      current.sessionCount += 1;
      if (liveTask?.title) {
        current.title = liveTask.title;
        current.isDeleted = false;
      }
      taskTotals.set(s.taskId, current);
    }
  }

  let mostFocusedTask = null;
  for (const item of taskTotals.values()) {
    if (
      !mostFocusedTask ||
      item.totalMinutes > mostFocusedTask.totalMinutes ||
      (item.totalMinutes === mostFocusedTask.totalMinutes &&
        item.sessionCount > mostFocusedTask.sessionCount)
    ) {
      mostFocusedTask = item;
    }
  }

  return {
    todaySessions,
    todayMinutes,
    weekSessions,
    weekMinutes,
    mostFocusedTask,
  };
}

export function getTaskFocusStats(taskId, sessions = []) {
  if (!taskId) return { sessionCount: 0, totalMinutes: 0 };
  let sessionCount = 0;
  let totalMinutes = 0;
  for (const s of sessions) {
    if (s.taskId === taskId) {
      sessionCount += 1;
      totalMinutes += s.durationMinutes;
    }
  }
  return { sessionCount, totalMinutes };
}

export function getTimeBlockFocusStats(timeBlockId, sessions = []) {
  if (!timeBlockId) return { sessionCount: 0, totalMinutes: 0 };
  let sessionCount = 0;
  let totalMinutes = 0;
  for (const s of sessions) {
    if (s.timeBlockId === timeBlockId) {
      sessionCount += 1;
      totalMinutes += s.durationMinutes;
    }
  }
  return { sessionCount, totalMinutes };
}

export function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99]; // soft C5 - E5 - G5 triad chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.7);
    });
  } catch {
    // Ignore audio errors when autoplay/audio context is restricted
  }
}

export async function requestBrowserNotificationPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendFocusNotification(title, body) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body });
  } catch {
    // Ignore notification restrictions
  }
}
