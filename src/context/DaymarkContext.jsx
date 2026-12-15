import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayKey } from '../utils/dateUtils';
import {
  freezePastHabitSnapshots,
  getDaysForScheduleType,
  syncTodayHabitSnapshot,
} from '../utils/calculations';
import {
  buildExportPayload,
  clearAllStoredData,
  createId,
  DEFAULT_BLOCK_CATEGORIES,
  DEFAULT_POMODORO_SETTINGS,
  DEFAULT_PREFERENCES,
  DEFAULT_TIMER_STATE,
  loadStoredData,
  parseAndValidateImport,
  persistAllData,
  saveEntity,
  STORAGE_KEYS,
  validatePomodoroSettings,
} from '../utils/storage';
import {
  getModeDurationSeconds,
  getModeLabel,
  playGentleChime,
  resolveCompletedTimerTransition,
  sendFocusNotification,
} from '../utils/pomodoroUtils';
import { validateTimeBlock } from '../utils/timeBlockUtils';

const DaymarkContext = createContext(null);

function initializeAppData() {
  const loaded = loadStoredData();
  const todayKey = getTodayKey();
  const frozenSnapshots = freezePastHabitSnapshots(
    loaded.habits,
    loaded.habitSnapshots,
    loaded.habitCompletions,
    todayKey
  );
  const syncedSnapshots = syncTodayHabitSnapshot(loaded.habits, frozenSnapshots, todayKey);

  if (syncedSnapshots !== loaded.habitSnapshots) {
    saveEntity(STORAGE_KEYS.HABIT_SNAPSHOTS, syncedSnapshots);
  }

  let pomodoroSessions = loaded.pomodoroSessions;
  let pomodoroTimerState = loaded.pomodoroTimerState;

  // Recover cleanly if a running timer expired while the browser was closed
  const expiredTransition = resolveCompletedTimerTransition({
    timerState: pomodoroTimerState,
    settings: loaded.pomodoroSettings,
    existingSessions: pomodoroSessions,
    tasks: loaded.tasks,
    timeBlocks: loaded.timeBlocks,
    nowMs: Date.now(),
  });

  if (expiredTransition) {
    if (expiredTransition.newSession) {
      pomodoroSessions = [expiredTransition.newSession, ...pomodoroSessions];
      saveEntity(STORAGE_KEYS.POMODORO_SESSIONS, pomodoroSessions);
    }
    pomodoroTimerState = expiredTransition.nextTimerState;
    saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, pomodoroTimerState);
  }

  return {
    ...loaded,
    habitSnapshots: syncedSnapshots,
    pomodoroSessions,
    pomodoroTimerState,
  };
}

export function DaymarkProvider({ children }) {
  const [data, setData] = useState(initializeAppData);
  const [todayKey, setTodayKey] = useState(getTodayKey);
  const [toast, setToast] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const completingRef = useRef(false);
  const timeBlocksRef = useRef(data.timeBlocks);
  timeBlocksRef.current = data.timeBlocks;

  const notify = useCallback((message, tone = 'info') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  // Keep todayKey accurate across midnight if the app stays open overnight
  useEffect(() => {
    const interval = setInterval(() => {
      const current = getTodayKey();
      if (current !== todayKey) {
        setTodayKey(current);
        setData((prev) => {
          const frozen = freezePastHabitSnapshots(
            prev.habits,
            prev.habitSnapshots,
            prev.habitCompletions,
            current
          );
          const synced = syncTodayHabitSnapshot(prev.habits, frozen, current);
          saveEntity(STORAGE_KEYS.HABIT_SNAPSHOTS, synced);
          return { ...prev, habitSnapshots: synced };
        });
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [todayKey]);

  // Process timer completion once when targetEndMs is reached (live or after tab wake)
  const checkTimerExpiry = useCallback(() => {
    if (completingRef.current) return;
    const currentNow = Date.now();
    setNowMs(currentNow);

    setData((prev) => {
      const transition = resolveCompletedTimerTransition({
        timerState: prev.pomodoroTimerState,
        settings: prev.pomodoroSettings,
        existingSessions: prev.pomodoroSessions,
        tasks: prev.tasks,
        timeBlocks: prev.timeBlocks,
        nowMs: currentNow,
      });

      if (!transition) return prev;
      completingRef.current = true;

      let nextSessions = prev.pomodoroSessions;
      if (transition.newSession) {
        nextSessions = [transition.newSession, ...prev.pomodoroSessions];
        saveEntity(STORAGE_KEYS.POMODORO_SESSIONS, nextSessions);
      }
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, transition.nextTimerState);

      queueMicrotask(() => {
        completingRef.current = false;
        const completedLabel = getModeLabel(transition.completedMode);
        if (!transition.expiredWhileAway) {
          if (prev.pomodoroSettings.soundEnabled) {
            playGentleChime();
          }
          if (prev.pomodoroSettings.notificationsEnabled) {
            sendFocusNotification(
              `${completedLabel} complete`,
              transition.autoStarted
                ? `Starting ${getModeLabel(transition.nextTimerState.mode)}.`
                : `Ready for ${getModeLabel(transition.nextTimerState.mode)}.`
            );
          }
        }
        notify(
          transition.completedMode === 'focus'
            ? 'Focus session completed and logged!'
            : 'Break complete — ready to focus.',
          'success'
        );
      });

      return {
        ...prev,
        pomodoroSessions: nextSessions,
        pomodoroTimerState: transition.nextTimerState,
      };
    });
  }, [notify]);

  // Timestamp-driven tick while timer is running (no LocalStorage writes on tick!)
  useEffect(() => {
    if (data.pomodoroTimerState.status !== 'running') return undefined;

    checkTimerExpiry();
    const interval = setInterval(checkTimerExpiry, 500);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkTimerExpiry();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [data.pomodoroTimerState.status, data.pomodoroTimerState.targetEndMs, checkTimerExpiry]);

  const liveRemainingSeconds = useMemo(() => {
    const ts = data.pomodoroTimerState;
    if (ts.status === 'running' && ts.targetEndMs) {
      return Math.max(0, Math.ceil((ts.targetEndMs - nowMs) / 1000));
    }
    return ts.remainingSeconds;
  }, [data.pomodoroTimerState, nowMs]);

  // Habit actions (unchanged)
  const addHabit = useCallback(
    ({ name, category = '', scheduleType = 'everyday', customDays = [] }) => {
      const trimmedName = name.trim();
      if (!trimmedName) return null;
      const currentToday = getTodayKey();
      const daysOfWeek = getDaysForScheduleType(scheduleType, customDays);
      const newHabit = {
        id: createId('hab'),
        name: trimmedName,
        category: category.trim(),
        scheduleType,
        daysOfWeek,
        createdAt: currentToday,
        deletedAt: null,
      };

      setData((prev) => {
        const nextHabits = [...prev.habits, newHabit];
        const frozen = freezePastHabitSnapshots(
          prev.habits,
          prev.habitSnapshots,
          prev.habitCompletions,
          currentToday
        );
        const synced = syncTodayHabitSnapshot(nextHabits, frozen, currentToday);
        saveEntity(STORAGE_KEYS.HABITS, nextHabits);
        saveEntity(STORAGE_KEYS.HABIT_SNAPSHOTS, synced);
        return { ...prev, habits: nextHabits, habitSnapshots: synced };
      });

      notify(`Added habit "${trimmedName}"`, 'success');
      return newHabit;
    },
    [notify]
  );

  const updateHabit = useCallback(
    (habitId, { name, category = '', scheduleType, customDays = [] }) => {
      const trimmedName = name.trim();
      if (!trimmedName) return;
      const currentToday = getTodayKey();
      const daysOfWeek = getDaysForScheduleType(scheduleType, customDays);

      setData((prev) => {
        const frozenPast = freezePastHabitSnapshots(
          prev.habits,
          prev.habitSnapshots,
          prev.habitCompletions,
          currentToday
        );

        const nextHabits = prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                name: trimmedName,
                category: category.trim(),
                scheduleType,
                daysOfWeek,
              }
            : h
        );

        const syncedSnapshots = syncTodayHabitSnapshot(nextHabits, frozenPast, currentToday);

        const stillScheduledToday = (syncedSnapshots[currentToday] || []).some((h) => h.id === habitId);
        let nextCompletions = prev.habitCompletions;
        if (!stillScheduledToday && (prev.habitCompletions[currentToday] || []).includes(habitId)) {
          nextCompletions = {
            ...prev.habitCompletions,
            [currentToday]: prev.habitCompletions[currentToday].filter((id) => id !== habitId),
          };
          saveEntity(STORAGE_KEYS.HABIT_COMPLETIONS, nextCompletions);
        }

        saveEntity(STORAGE_KEYS.HABITS, nextHabits);
        saveEntity(STORAGE_KEYS.HABIT_SNAPSHOTS, syncedSnapshots);

        return {
          ...prev,
          habits: nextHabits,
          habitSnapshots: syncedSnapshots,
          habitCompletions: nextCompletions,
        };
      });

      notify(`Updated habit "${trimmedName}"`, 'success');
    },
    [notify]
  );

  const deleteHabit = useCallback(
    (habitId) => {
      const currentToday = getTodayKey();
      setData((prev) => {
        const frozenPast = freezePastHabitSnapshots(
          prev.habits,
          prev.habitSnapshots,
          prev.habitCompletions,
          currentToday
        );

        const target = prev.habits.find((h) => h.id === habitId);
        const nextHabits = prev.habits.map((h) =>
          h.id === habitId ? { ...h, deletedAt: currentToday } : h
        );

        const syncedSnapshots = syncTodayHabitSnapshot(nextHabits, frozenPast, currentToday);

        let nextCompletions = prev.habitCompletions;
        if ((prev.habitCompletions[currentToday] || []).includes(habitId)) {
          nextCompletions = {
            ...prev.habitCompletions,
            [currentToday]: prev.habitCompletions[currentToday].filter((id) => id !== habitId),
          };
          saveEntity(STORAGE_KEYS.HABIT_COMPLETIONS, nextCompletions);
        }

        saveEntity(STORAGE_KEYS.HABITS, nextHabits);
        saveEntity(STORAGE_KEYS.HABIT_SNAPSHOTS, syncedSnapshots);
        if (target) {
          notify(`Removed "${target.name}" from active habits`, 'info');
        }

        return {
          ...prev,
          habits: nextHabits,
          habitSnapshots: syncedSnapshots,
          habitCompletions: nextCompletions,
        };
      });
    },
    [notify]
  );

  const toggleHabitCompletion = useCallback((habitId, dateKey = getTodayKey()) => {
    setData((prev) => {
      const existing = prev.habitCompletions[dateKey] || [];
      const isDone = existing.includes(habitId);
      const updatedForDate = isDone ? existing.filter((id) => id !== habitId) : [...existing, habitId];

      const nextCompletions = {
        ...prev.habitCompletions,
        [dateKey]: updatedForDate,
      };
      saveEntity(STORAGE_KEYS.HABIT_COMPLETIONS, nextCompletions);

      return {
        ...prev,
        habitCompletions: nextCompletions,
      };
    });
  }, []);

  // Task actions (unchanged core + preserves session snapshots if task deleted)
  const addTask = useCallback(
    ({ title, description = '', dueDate = getTodayKey(), priority = 'medium' }) => {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) return null;
      const newTask = {
        id: createId('tsk'),
        title: trimmedTitle,
        description: description.trim(),
        dueDate,
        priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
        completed: false,
        completedAt: null,
        createdAt: getTodayKey(),
      };

      setData((prev) => {
        const nextTasks = [newTask, ...prev.tasks];
        saveEntity(STORAGE_KEYS.TASKS, nextTasks);
        return { ...prev, tasks: nextTasks };
      });

      notify(`Added task "${trimmedTitle}"`, 'success');
      return newTask;
    },
    [notify]
  );

  const updateTask = useCallback(
    (taskId, updates) => {
      setData((prev) => {
        const nextTasks = prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextTitle = typeof updates.title === 'string' ? updates.title.trim() || t.title : t.title;
          return {
            ...t,
            ...updates,
            title: nextTitle,
            description:
              typeof updates.description === 'string' ? updates.description.trim() : t.description,
          };
        });
        saveEntity(STORAGE_KEYS.TASKS, nextTasks);
        return { ...prev, tasks: nextTasks };
      });
      notify('Task updated', 'success');
    },
    [notify]
  );

  const toggleTaskCompletion = useCallback((taskId) => {
    const currentToday = getTodayKey();
    setData((prev) => {
      const nextTasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          completedAt: nextCompleted ? currentToday : null,
        };
      });
      saveEntity(STORAGE_KEYS.TASKS, nextTasks);
      return { ...prev, tasks: nextTasks };
    });
  }, []);

  const deleteTask = useCallback(
    (taskId) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        const nextTasks = prev.tasks.filter((t) => t.id !== taskId);
        saveEntity(STORAGE_KEYS.TASKS, nextTasks);

        // Clear linkedTaskId on active timer or future blocks if deleted, while keeping historical session snapshots intact!
        let nextTimer = prev.pomodoroTimerState;
        if (nextTimer.linkedTaskId === taskId) {
          nextTimer = { ...nextTimer, linkedTaskId: null };
          saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
        }

        const blocksChanged = prev.timeBlocks.some((b) => b.linkedTaskId === taskId);
        const nextBlocks = blocksChanged
          ? prev.timeBlocks.map((b) => (b.linkedTaskId === taskId ? { ...b, linkedTaskId: null } : b))
          : prev.timeBlocks;
        if (blocksChanged) {
          saveEntity(STORAGE_KEYS.TIME_BLOCKS, nextBlocks);
        }

        if (target) {
          notify(`Deleted task "${target.title}"`, 'info');
        }
        return {
          ...prev,
          tasks: nextTasks,
          pomodoroTimerState: nextTimer,
          timeBlocks: nextBlocks,
        };
      });
    },
    [notify]
  );

  // Journal actions (unchanged)
  const saveJournalEntry = useCallback((dateKey, content) => {
    const timestamp = new Date().toISOString();
    setData((prev) => {
      const nextJournal = {
        ...prev.journalEntries,
        [dateKey]: {
          date: dateKey,
          content,
          updatedAt: timestamp,
        },
      };
      saveEntity(STORAGE_KEYS.JOURNAL, nextJournal);
      return { ...prev, journalEntries: nextJournal };
    });
    return timestamp;
  }, []);

  // Pomodoro Timer actions
  const updatePomodoroSettings = useCallback(
    (updates) => {
      setData((prev) => {
        const nextSettings = validatePomodoroSettings({ ...prev.pomodoroSettings, ...updates });
        saveEntity(STORAGE_KEYS.POMODORO_SETTINGS, nextSettings);

        let nextTimer = prev.pomodoroTimerState;
        if (nextTimer.status === 'idle') {
          const nextDuration = getModeDurationSeconds(nextTimer.mode, nextSettings);
          nextTimer = {
            ...nextTimer,
            durationSeconds: nextDuration,
            remainingSeconds: nextDuration,
          };
          saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
        }

        return {
          ...prev,
          pomodoroSettings: nextSettings,
          pomodoroTimerState: nextTimer,
        };
      });
      notify('Timer settings saved', 'success');
    },
    [notify]
  );

  const startTimer = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    setData((prev) => {
      const ts = prev.pomodoroTimerState;
      if (ts.status === 'running') return prev;
      const durationSeconds =
        ts.status === 'paused'
          ? ts.durationSeconds
          : getModeDurationSeconds(ts.mode, prev.pomodoroSettings);
      const remainingSeconds = ts.status === 'paused' ? ts.remainingSeconds : durationSeconds;
      const sessionId = ts.status === 'paused' && ts.sessionId ? ts.sessionId : createId('pom');
      const nextTimer = {
        ...ts,
        status: 'running',
        durationSeconds,
        remainingSeconds,
        targetEndMs: currentNow + remainingSeconds * 1000,
        sessionId,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
  }, []);

  const pauseTimer = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    setData((prev) => {
      const ts = prev.pomodoroTimerState;
      if (ts.status !== 'running' || !ts.targetEndMs) return prev;
      const remainingSeconds = Math.max(0, Math.ceil((ts.targetEndMs - currentNow) / 1000));
      const nextTimer = {
        ...ts,
        status: 'paused',
        remainingSeconds,
        targetEndMs: null,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    setData((prev) => {
      const ts = prev.pomodoroTimerState;
      if (ts.status !== 'paused') return prev;
      const remainingSeconds = Math.max(1, ts.remainingSeconds);
      const nextTimer = {
        ...ts,
        status: 'running',
        targetEndMs: currentNow + remainingSeconds * 1000,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setData((prev) => {
      const ts = prev.pomodoroTimerState;
      const durationSeconds = getModeDurationSeconds(ts.mode, prev.pomodoroSettings);
      const nextTimer = {
        ...ts,
        status: 'idle',
        durationSeconds,
        remainingSeconds: durationSeconds,
        targetEndMs: null,
        sessionId: null,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
  }, []);

  const skipTimerSession = useCallback(() => {
    setData((prev) => {
      const ts = prev.pomodoroTimerState;
      let nextMode = 'focus';
      let nextCycle = ts.completedFocusInCycle;
      if (ts.mode === 'focus') {
        nextMode = 'shortBreak';
      } else if (ts.mode === 'longBreak') {
        nextCycle = 0;
        nextMode = 'focus';
      } else {
        nextMode = 'focus';
      }
      const nextDuration = getModeDurationSeconds(nextMode, prev.pomodoroSettings);
      const nextTimer = {
        ...ts,
        mode: nextMode,
        status: 'idle',
        durationSeconds: nextDuration,
        remainingSeconds: nextDuration,
        targetEndMs: null,
        completedFocusInCycle: nextCycle,
        sessionId: null,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
    notify('Skipped to next session', 'info');
  }, [notify]);

  const setTimerMode = useCallback((mode) => {
    if (!['focus', 'shortBreak', 'longBreak'].includes(mode)) return;
    setData((prev) => {
      const durationSeconds = getModeDurationSeconds(mode, prev.pomodoroSettings);
      const nextTimer = {
        ...prev.pomodoroTimerState,
        mode,
        status: 'idle',
        durationSeconds,
        remainingSeconds: durationSeconds,
        targetEndMs: null,
        sessionId: null,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
  }, []);

  const setTimerContext = useCallback(({ linkedTaskId = null, linkedTimeBlockId = null, linkedTimeBlockTitle = '' }) => {
    setData((prev) => {
      const nextTimer = {
        ...prev.pomodoroTimerState,
        linkedTaskId,
        linkedTimeBlockId,
        linkedTimeBlockTitle,
      };
      saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
      return { ...prev, pomodoroTimerState: nextTimer };
    });
  }, []);

  const launchFocusSession = useCallback(
    ({ taskId = null, timeBlockId = null, timeBlockTitle = '', autoStart = true }) => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      setData((prev) => {
        const block = timeBlockId ? prev.timeBlocks.find((b) => b.id === timeBlockId) : null;
        const resolvedTaskId = taskId ?? block?.linkedTaskId ?? null;
        const resolvedBlockTitle = timeBlockTitle || block?.title || '';
        const durationSeconds = getModeDurationSeconds('focus', prev.pomodoroSettings);

        const nextTimer = {
          ...prev.pomodoroTimerState,
          mode: 'focus',
          status: autoStart ? 'running' : 'idle',
          durationSeconds,
          remainingSeconds: durationSeconds,
          targetEndMs: autoStart ? currentNow + durationSeconds * 1000 : null,
          linkedTaskId: resolvedTaskId,
          linkedTimeBlockId: timeBlockId || null,
          linkedTimeBlockTitle: resolvedBlockTitle,
          sessionId: autoStart ? createId('pom') : null,
        };
        saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
        return { ...prev, pomodoroTimerState: nextTimer };
      });
    },
    []
  );

  // Time Block actions
  const addTimeBlock = useCallback(
    (payload) => {
      const check = validateTimeBlock(payload, timeBlocksRef.current, null);
      if (!check.valid) return check;

      const allCats = [...DEFAULT_BLOCK_CATEGORIES, ...data.customBlockCategories];
      const catMatch = allCats.find((c) => c.label === payload.category);
      const newBlock = {
        id: createId('blk'),
        title: payload.title.trim(),
        description: (payload.description || '').trim(),
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        category: payload.category || 'Other',
        colorKey: payload.colorKey || catMatch?.colorKey || 'lavender',
        linkedTaskId: payload.linkedTaskId || null,
        status: 'planned',
        createdAt: new Date().toISOString(),
      };

      setData((prev) => {
        const nextBlocks = [...prev.timeBlocks, newBlock];
        saveEntity(STORAGE_KEYS.TIME_BLOCKS, nextBlocks);
        return { ...prev, timeBlocks: nextBlocks };
      });

      notify(`Scheduled "${newBlock.title}"`, 'success');
      return { valid: true, block: newBlock };
    },
    [data.customBlockCategories, notify]
  );

  const updateTimeBlock = useCallback(
    (blockId, payload) => {
      const existing = timeBlocksRef.current.find((b) => b.id === blockId);
      if (!existing) {
        return { valid: false, message: 'Time block not found.' };
      }

      const merged = { ...existing, ...payload };
      const check = validateTimeBlock(merged, timeBlocksRef.current, blockId);
      if (!check.valid) return check;

      setData((prev) => {
        const nextBlocks = prev.timeBlocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                ...payload,
                title: merged.title.trim(),
                description: (merged.description || '').trim(),
              }
            : b
        );
        saveEntity(STORAGE_KEYS.TIME_BLOCKS, nextBlocks);

        let nextTimer = prev.pomodoroTimerState;
        if (nextTimer.linkedTimeBlockId === blockId) {
          nextTimer = { ...nextTimer, linkedTimeBlockTitle: merged.title.trim() };
          saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
        }

        return { ...prev, timeBlocks: nextBlocks, pomodoroTimerState: nextTimer };
      });

      notify('Time block updated', 'success');
      return { valid: true };
    },
    [notify]
  );

  const setTimeBlockStatus = useCallback(
    (blockId, status) => {
      if (!['planned', 'completed', 'skipped'].includes(status)) return;
      setData((prev) => {
        const nextBlocks = prev.timeBlocks.map((b) => (b.id === blockId ? { ...b, status } : b));
        saveEntity(STORAGE_KEYS.TIME_BLOCKS, nextBlocks);
        return { ...prev, timeBlocks: nextBlocks };
      });
      if (status === 'completed') notify('Time block marked completed', 'success');
      else if (status === 'skipped') notify('Time block marked skipped', 'info');
      else notify('Time block restored to planned', 'info');
    },
    [notify]
  );

  const deleteTimeBlock = useCallback(
    (blockId) => {
      setData((prev) => {
        const target = prev.timeBlocks.find((b) => b.id === blockId);
        const nextBlocks = prev.timeBlocks.filter((b) => b.id !== blockId);
        saveEntity(STORAGE_KEYS.TIME_BLOCKS, nextBlocks);

        let nextTimer = prev.pomodoroTimerState;
        if (nextTimer.linkedTimeBlockId === blockId) {
          nextTimer = { ...nextTimer, linkedTimeBlockId: null, linkedTimeBlockTitle: '' };
          saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, nextTimer);
        }

        if (target) notify(`Deleted "${target.title}"`, 'info');
        return { ...prev, timeBlocks: nextBlocks, pomodoroTimerState: nextTimer };
      });
    },
    [notify]
  );

  const addCustomBlockCategory = useCallback(
    ({ label, colorKey = 'lavender' }) => {
      const trimmed = label.trim();
      if (!trimmed) return null;
      const newCat = {
        id: trimmed,
        label: trimmed,
        colorKey,
        isCustom: true,
      };
      setData((prev) => {
        const exists = [...DEFAULT_BLOCK_CATEGORIES, ...prev.customBlockCategories].some(
          (c) => c.label.toLowerCase() === trimmed.toLowerCase()
        );
        if (exists) return prev;
        const nextCats = [...prev.customBlockCategories, newCat];
        saveEntity(STORAGE_KEYS.TIME_BLOCK_CATEGORIES, nextCats);
        return { ...prev, customBlockCategories: nextCats };
      });
      notify(`Added category "${trimmed}"`, 'success');
      return newCat;
    },
    [notify]
  );

  // Preferences & Backup actions
  const updatePreferences = useCallback((updates) => {
    setData((prev) => {
      const nextPrefs = { ...prev.preferences, ...updates };
      saveEntity(STORAGE_KEYS.PREFERENCES, nextPrefs);
      return { ...prev, preferences: nextPrefs };
    });
  }, []);

  const exportBackup = useCallback(() => {
    const payload = buildExportPayload(data);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daymark-backup-${getTodayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Backup exported as JSON', 'success');
  }, [data, notify]);

  const importBackup = useCallback(
    (rawJsonText) => {
      const validated = parseAndValidateImport(rawJsonText);
      const currentToday = getTodayKey();
      const frozen = freezePastHabitSnapshots(
        validated.habits,
        validated.habitSnapshots,
        validated.habitCompletions,
        currentToday
      );
      const synced = syncTodayHabitSnapshot(validated.habits, frozen, currentToday);

      let pomodoroSessions = validated.pomodoroSessions;
      let pomodoroTimerState = validated.pomodoroTimerState;
      const expired = resolveCompletedTimerTransition({
        timerState: pomodoroTimerState,
        settings: validated.pomodoroSettings,
        existingSessions: pomodoroSessions,
        tasks: validated.tasks,
        timeBlocks: validated.timeBlocks,
        nowMs: Date.now(),
      });
      if (expired) {
        if (expired.newSession) pomodoroSessions = [expired.newSession, ...pomodoroSessions];
        pomodoroTimerState = expired.nextTimerState;
      }

      const finalData = {
        ...validated,
        habitSnapshots: synced,
        pomodoroSessions,
        pomodoroTimerState,
      };
      persistAllData(finalData);
      setData(finalData);
      notify('Backup restored successfully', 'success');
    },
    [notify]
  );

  const resetAllData = useCallback(() => {
    clearAllStoredData();
    const empty = {
      habits: [],
      habitCompletions: {},
      habitSnapshots: {},
      tasks: [],
      journalEntries: {},
      preferences: { ...DEFAULT_PREFERENCES },
      pomodoroSettings: { ...DEFAULT_POMODORO_SETTINGS },
      pomodoroSessions: [],
      pomodoroTimerState: { ...DEFAULT_TIMER_STATE },
      timeBlocks: [],
      customBlockCategories: [],
    };
    setData(empty);
    notify('All Daymark data cleared', 'info');
  }, [notify]);

  const allBlockCategories = useMemo(
    () => [...DEFAULT_BLOCK_CATEGORIES, ...data.customBlockCategories],
    [data.customBlockCategories]
  );

  const value = useMemo(
    () => ({
      ...data,
      allBlockCategories,
      liveRemainingSeconds,
      todayKey,
      toast,
      notify,
      clearToast: () => setToast(null),
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      addTask,
      updateTask,
      toggleTaskCompletion,
      deleteTask,
      saveJournalEntry,
      updatePomodoroSettings,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      skipTimerSession,
      setTimerMode,
      setTimerContext,
      launchFocusSession,
      addTimeBlock,
      updateTimeBlock,
      setTimeBlockStatus,
      deleteTimeBlock,
      addCustomBlockCategory,
      updatePreferences,
      exportBackup,
      importBackup,
      resetAllData,
    }),
    [
      data,
      allBlockCategories,
      liveRemainingSeconds,
      todayKey,
      toast,
      notify,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabitCompletion,
      addTask,
      updateTask,
      toggleTaskCompletion,
      deleteTask,
      saveJournalEntry,
      updatePomodoroSettings,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      skipTimerSession,
      setTimerMode,
      setTimerContext,
      launchFocusSession,
      addTimeBlock,
      updateTimeBlock,
      setTimeBlockStatus,
      deleteTimeBlock,
      addCustomBlockCategory,
      updatePreferences,
      exportBackup,
      importBackup,
      resetAllData,
    ]
  );

  return <DaymarkContext.Provider value={value}>{children}</DaymarkContext.Provider>;
}

export function useDaymark() {
  const ctx = useContext(DaymarkContext);
  if (!ctx) {
    throw new Error('useDaymark must be used within DaymarkProvider');
  }
  return ctx;
}
