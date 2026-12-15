import { getTodayKey } from './dateUtils.js';

export const STORAGE_KEYS = {
  HABITS: 'daymark.habits.v1',
  HABIT_COMPLETIONS: 'daymark.habitCompletions.v1',
  HABIT_SNAPSHOTS: 'daymark.habitSnapshots.v1',
  TASKS: 'daymark.tasks.v1',
  JOURNAL: 'daymark.journal.v1',
  PREFERENCES: 'daymark.preferences.v1',
  POMODORO_SETTINGS: 'daymark.pomodoroSettings.v1',
  POMODORO_SESSIONS: 'daymark.pomodoroSessions.v1',
  POMODORO_TIMER_STATE: 'daymark.pomodoroTimerState.v1',
  TIME_BLOCKS: 'daymark.timeBlocks.v1',
  TIME_BLOCK_CATEGORIES: 'daymark.timeBlockCategories.v1',
};

export const DEFAULT_PREFERENCES = {
  userName: '',
  lastQuoteIndex: 0,
};

export const DEFAULT_POMODORO_SETTINGS = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoTransition: false,
  soundEnabled: true,
  notificationsEnabled: false,
  longBreaksEnabled: true,
};

export const DEFAULT_TIMER_STATE = {
  mode: 'focus', // 'focus' | 'shortBreak' | 'longBreak'
  status: 'idle', // 'idle' | 'running' | 'paused'
  durationSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  targetEndMs: null,
  completedFocusInCycle: 0,
  linkedTaskId: null,
  linkedTimeBlockId: null,
  linkedTimeBlockTitle: '',
  sessionId: null,
  recordedSessionId: null,
};

export const DEFAULT_BLOCK_CATEGORIES = [
  { id: 'Study', label: 'Study', colorKey: 'lavender', isCustom: false },
  { id: 'Coding / Development', label: 'Coding / Development', colorKey: 'sky', isCustom: false },
  { id: 'Personal', label: 'Personal', colorKey: 'cherry', isCustom: false },
  { id: 'Health & Fitness', label: 'Health & Fitness', colorKey: 'sage', isCustom: false },
  { id: 'Reading', label: 'Reading', colorKey: 'butter', isCustom: false },
  { id: 'Work', label: 'Work', colorKey: 'peach', isCustom: false },
  { id: 'Break', label: 'Break', colorKey: 'sage', isCustom: false },
  { id: 'Other', label: 'Other', colorKey: 'lavender', isCustom: false },
];

const VALID_COLOR_KEYS = ['lavender', 'sage', 'cherry', 'peach', 'butter', 'sky'];

export function createId(prefix = 'dm') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function safeParseJSON(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (err) {
    console.warn('[Daymark] Failed to parse localStorage entry, using fallback:', err);
    return fallback;
  }
}

export function isValidDateKey(val) {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function isValidTimeString(val) {
  return typeof val === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(val);
}

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function validateHabits(data) {
  if (!Array.isArray(data)) return [];
  return data
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string')
    .map((h) => ({
      id: h.id,
      name: h.name.trim() || 'Untitled Habit',
      category: typeof h.category === 'string' ? h.category.trim() : '',
      scheduleType: ['everyday', 'weekdays', 'weekends', 'custom'].includes(h.scheduleType)
        ? h.scheduleType
        : 'everyday',
      daysOfWeek: Array.isArray(h.daysOfWeek)
        ? [...new Set(h.daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
        : [0, 1, 2, 3, 4, 5, 6],
      createdAt: isValidDateKey(h.createdAt) ? h.createdAt : getTodayKey(),
      deletedAt: isValidDateKey(h.deletedAt) ? h.deletedAt : null,
    }));
}

function validateHabitCompletions(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const clean = {};
  for (const [dateKey, ids] of Object.entries(data)) {
    if (isValidDateKey(dateKey) && Array.isArray(ids)) {
      clean[dateKey] = [...new Set(ids.filter((id) => typeof id === 'string'))];
    }
  }
  return clean;
}

function validateHabitSnapshots(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const clean = {};
  for (const [dateKey, list] of Object.entries(data)) {
    if (isValidDateKey(dateKey) && Array.isArray(list)) {
      clean[dateKey] = list
        .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
        .map((item) => ({
          id: item.id,
          name: typeof item.name === 'string' ? item.name : 'Habit',
          category: typeof item.category === 'string' ? item.category : '',
        }));
    }
  }
  return clean;
}

function validateTasks(data) {
  if (!Array.isArray(data)) return [];
  return data
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.title === 'string')
    .map((t) => ({
      id: t.id,
      title: t.title.trim() || 'Untitled Task',
      description: typeof t.description === 'string' ? t.description : '',
      dueDate: isValidDateKey(t.dueDate) ? t.dueDate : getTodayKey(),
      priority: ['low', 'medium', 'high'].includes(t.priority) ? t.priority : 'medium',
      completed: Boolean(t.completed),
      completedAt: isValidDateKey(t.completedAt) ? t.completedAt : null,
      createdAt: isValidDateKey(t.createdAt) ? t.createdAt : getTodayKey(),
    }));
}

function validateJournal(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const clean = {};
  for (const [dateKey, entry] of Object.entries(data)) {
    if (isValidDateKey(dateKey) && entry && typeof entry === 'object') {
      clean[dateKey] = {
        date: dateKey,
        content: typeof entry.content === 'string' ? entry.content : '',
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : null,
      };
    }
  }
  return clean;
}

function validatePreferences(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ...DEFAULT_PREFERENCES };
  }
  return {
    userName: typeof data.userName === 'string' ? data.userName : '',
    lastQuoteIndex: Number.isInteger(data.lastQuoteIndex) ? data.lastQuoteIndex : 0,
  };
}

export function validatePomodoroSettings(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ...DEFAULT_POMODORO_SETTINGS };
  }
  return {
    focusMinutes: clampInt(data.focusMinutes, 1, 180, DEFAULT_POMODORO_SETTINGS.focusMinutes),
    shortBreakMinutes: clampInt(data.shortBreakMinutes, 1, 60, DEFAULT_POMODORO_SETTINGS.shortBreakMinutes),
    longBreakMinutes: clampInt(data.longBreakMinutes, 1, 90, DEFAULT_POMODORO_SETTINGS.longBreakMinutes),
    longBreakInterval: clampInt(data.longBreakInterval, 2, 12, DEFAULT_POMODORO_SETTINGS.longBreakInterval),
    autoTransition: Boolean(data.autoTransition),
    soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : DEFAULT_POMODORO_SETTINGS.soundEnabled,
    notificationsEnabled: Boolean(data.notificationsEnabled),
    longBreaksEnabled:
      typeof data.longBreaksEnabled === 'boolean'
        ? data.longBreaksEnabled
        : DEFAULT_POMODORO_SETTINGS.longBreaksEnabled,
  };
}

export function validatePomodoroSessions(data) {
  if (!Array.isArray(data)) return [];
  const seenIds = new Set();
  const clean = [];
  for (const s of data) {
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || seenIds.has(s.id)) continue;
    seenIds.add(s.id);
    clean.push({
      id: s.id,
      date: isValidDateKey(s.date) ? s.date : getTodayKey(),
      completedAt: typeof s.completedAt === 'string' ? s.completedAt : new Date().toISOString(),
      durationMinutes: clampInt(s.durationMinutes, 1, 240, 25),
      mode: 'focus',
      taskId: typeof s.taskId === 'string' ? s.taskId : null,
      taskTitleSnapshot: typeof s.taskTitleSnapshot === 'string' ? s.taskTitleSnapshot : '',
      timeBlockId: typeof s.timeBlockId === 'string' ? s.timeBlockId : null,
      timeBlockTitleSnapshot: typeof s.timeBlockTitleSnapshot === 'string' ? s.timeBlockTitleSnapshot : '',
    });
  }
  return clean;
}

export function validateTimerState(data, settings = DEFAULT_POMODORO_SETTINGS) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    const defSec = settings.focusMinutes * 60;
    return { ...DEFAULT_TIMER_STATE, durationSeconds: defSec, remainingSeconds: defSec };
  }
  const mode = ['focus', 'shortBreak', 'longBreak'].includes(data.mode) ? data.mode : 'focus';
  const status = ['idle', 'running', 'paused'].includes(data.status) ? data.status : 'idle';
  const defaultSec =
    mode === 'focus'
      ? settings.focusMinutes * 60
      : mode === 'shortBreak'
      ? settings.shortBreakMinutes * 60
      : settings.longBreakMinutes * 60;

  const durationSeconds = clampInt(data.durationSeconds, 60, 10800, defaultSec);
  const remainingSeconds = clampInt(data.remainingSeconds, 0, 10800, durationSeconds);
  const targetEndMs =
    status === 'running' && typeof data.targetEndMs === 'number' && Number.isFinite(data.targetEndMs)
      ? data.targetEndMs
      : null;

  return {
    mode,
    status: status === 'running' && !targetEndMs ? 'paused' : status,
    durationSeconds,
    remainingSeconds,
    targetEndMs,
    completedFocusInCycle: clampInt(data.completedFocusInCycle, 0, 20, 0),
    linkedTaskId: typeof data.linkedTaskId === 'string' ? data.linkedTaskId : null,
    linkedTimeBlockId: typeof data.linkedTimeBlockId === 'string' ? data.linkedTimeBlockId : null,
    linkedTimeBlockTitle: typeof data.linkedTimeBlockTitle === 'string' ? data.linkedTimeBlockTitle : '',
    sessionId: typeof data.sessionId === 'string' ? data.sessionId : null,
    recordedSessionId: typeof data.recordedSessionId === 'string' ? data.recordedSessionId : null,
  };
}

export function validateTimeBlocks(data) {
  if (!Array.isArray(data)) return [];
  return data
    .filter(
      (b) =>
        b &&
        typeof b === 'object' &&
        typeof b.id === 'string' &&
        typeof b.title === 'string' &&
        isValidDateKey(b.date) &&
        isValidTimeString(b.startTime) &&
        isValidTimeString(b.endTime)
    )
    .map((b) => ({
      id: b.id,
      title: b.title.trim() || 'Untitled Block',
      description: typeof b.description === 'string' ? b.description : '',
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      category: typeof b.category === 'string' && b.category.trim() ? b.category.trim() : 'Other',
      colorKey: VALID_COLOR_KEYS.includes(b.colorKey) ? b.colorKey : 'lavender',
      linkedTaskId: typeof b.linkedTaskId === 'string' ? b.linkedTaskId : null,
      status: ['planned', 'completed', 'skipped'].includes(b.status) ? b.status : 'planned',
      createdAt: typeof b.createdAt === 'string' ? b.createdAt : new Date().toISOString(),
    }));
}

export function validateCustomCategories(data) {
  if (!Array.isArray(data)) return [];
  const seen = new Set(DEFAULT_BLOCK_CATEGORIES.map((c) => c.label.toLowerCase()));
  const clean = [];
  for (const item of data) {
    if (!item || typeof item !== 'object' || typeof item.label !== 'string') continue;
    const label = item.label.trim();
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    clean.push({
      id: typeof item.id === 'string' ? item.id : label,
      label,
      colorKey: VALID_COLOR_KEYS.includes(item.colorKey) ? item.colorKey : 'lavender',
      isCustom: true,
    });
  }
  return clean;
}

export function loadStoredData() {
  try {
    const pomodoroSettings = validatePomodoroSettings(
      safeParseJSON(localStorage.getItem(STORAGE_KEYS.POMODORO_SETTINGS), DEFAULT_POMODORO_SETTINGS)
    );
    return {
      habits: validateHabits(safeParseJSON(localStorage.getItem(STORAGE_KEYS.HABITS), [])),
      habitCompletions: validateHabitCompletions(
        safeParseJSON(localStorage.getItem(STORAGE_KEYS.HABIT_COMPLETIONS), {})
      ),
      habitSnapshots: validateHabitSnapshots(
        safeParseJSON(localStorage.getItem(STORAGE_KEYS.HABIT_SNAPSHOTS), {})
      ),
      tasks: validateTasks(safeParseJSON(localStorage.getItem(STORAGE_KEYS.TASKS), [])),
      journalEntries: validateJournal(safeParseJSON(localStorage.getItem(STORAGE_KEYS.JOURNAL), {})),
      preferences: validatePreferences(
        safeParseJSON(localStorage.getItem(STORAGE_KEYS.PREFERENCES), DEFAULT_PREFERENCES)
      ),
      pomodoroSettings,
      pomodoroSessions: validatePomodoroSessions(
        safeParseJSON(localStorage.getItem(STORAGE_KEYS.POMODORO_SESSIONS), [])
      ),
      pomodoroTimerState: validateTimerState(
        safeParseJSON(localStorage.getItem(STORAGE_KEYS.POMODORO_TIMER_STATE), null),
        pomodoroSettings
      ),
      timeBlocks: validateTimeBlocks(safeParseJSON(localStorage.getItem(STORAGE_KEYS.TIME_BLOCKS), [])),
      customBlockCategories: validateCustomCategories(
        safeParseJSON(localStorage.getItem(STORAGE_KEYS.TIME_BLOCK_CATEGORIES), [])
      ),
    };
  } catch (err) {
    console.error('[Daymark] Error reading localStorage:', err);
    return {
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
  }
}

export function saveEntity(storageKey, value) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`[Daymark] Error saving ${storageKey}:`, err);
    return false;
  }
}

export function buildExportPayload(data) {
  return {
    app: 'Daymark',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    data: {
      habits: data.habits,
      habitCompletions: data.habitCompletions,
      habitSnapshots: data.habitSnapshots,
      tasks: data.tasks,
      journalEntries: data.journalEntries,
      preferences: data.preferences,
      pomodoroSettings: data.pomodoroSettings,
      pomodoroSessions: data.pomodoroSessions,
      pomodoroTimerState: data.pomodoroTimerState,
      timeBlocks: data.timeBlocks,
      customBlockCategories: data.customBlockCategories,
    },
  };
}

export function parseAndValidateImport(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('The selected file does not contain valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup structure.');
  }

  const source = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

  const hasRecognizedField =
    'habits' in source ||
    'tasks' in source ||
    'journalEntries' in source ||
    'habitCompletions' in source ||
    'habitSnapshots' in source ||
    'timeBlocks' in source ||
    'pomodoroSessions' in source;

  if (!hasRecognizedField) {
    throw new Error('This JSON file does not appear to be a Daymark backup.');
  }

  const pomodoroSettings = validatePomodoroSettings(source.pomodoroSettings ?? DEFAULT_POMODORO_SETTINGS);

  return {
    habits: validateHabits(source.habits ?? []),
    habitCompletions: validateHabitCompletions(source.habitCompletions ?? {}),
    habitSnapshots: validateHabitSnapshots(source.habitSnapshots ?? {}),
    tasks: validateTasks(source.tasks ?? []),
    journalEntries: validateJournal(source.journalEntries ?? {}),
    preferences: validatePreferences(source.preferences ?? DEFAULT_PREFERENCES),
    pomodoroSettings,
    pomodoroSessions: validatePomodoroSessions(source.pomodoroSessions ?? []),
    pomodoroTimerState: validateTimerState(source.pomodoroTimerState ?? null, pomodoroSettings),
    timeBlocks: validateTimeBlocks(source.timeBlocks ?? []),
    customBlockCategories: validateCustomCategories(source.customBlockCategories ?? []),
  };
}

export function persistAllData(data) {
  saveEntity(STORAGE_KEYS.HABITS, data.habits);
  saveEntity(STORAGE_KEYS.HABIT_COMPLETIONS, data.habitCompletions);
  saveEntity(STORAGE_KEYS.HABIT_SNAPSHOTS, data.habitSnapshots);
  saveEntity(STORAGE_KEYS.TASKS, data.tasks);
  saveEntity(STORAGE_KEYS.JOURNAL, data.journalEntries);
  saveEntity(STORAGE_KEYS.PREFERENCES, data.preferences);
  saveEntity(STORAGE_KEYS.POMODORO_SETTINGS, data.pomodoroSettings);
  saveEntity(STORAGE_KEYS.POMODORO_SESSIONS, data.pomodoroSessions);
  saveEntity(STORAGE_KEYS.POMODORO_TIMER_STATE, data.pomodoroTimerState);
  saveEntity(STORAGE_KEYS.TIME_BLOCKS, data.timeBlocks);
  saveEntity(STORAGE_KEYS.TIME_BLOCK_CATEGORIES, data.customBlockCategories);
}

export function clearAllStoredData() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.error(`[Daymark] Error clearing ${key}:`, err);
    }
  });
}
