import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Check,
  ArrowRight,
  BookOpen,
  RefreshCw,
  CalendarClock,
  Timer,
  Play,
} from 'lucide-react';
import { useDaymark } from '../context/DaymarkContext';
import { sortTasks } from '../hooks/useTasks';
import { getDaySummary } from '../utils/calculations';
import { formatDisplayDate, getTimeGreeting } from '../utils/dateUtils';
import {
  computeDailyScheduleSummary,
  formatDurationMinutes,
  formatTime12h,
  getBlocksForDate,
  getCurrentMinutesOfDay,
  isBlockCurrentlyActive,
  timeStringToMinutes,
} from '../utils/timeBlockUtils';
import { formatCountdown, getFocusStatistics, getModeLabel } from '../utils/pomodoroUtils';
import { ProgressRing } from '../components/common/ProgressRing';
import { HabitForm } from '../components/habits/HabitForm';
import { TaskForm } from '../components/tasks/TaskForm';
import { TaskItem } from '../components/tasks/TaskItem';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { WeeklyProgressChart } from '../components/statistics/WeeklyProgressChart';
import '../components/dashboard/Dashboard.css';

const QUOTES = [
  'Small, steady marks quietly shape an entire season.',
  'Begin where you are; calm consistency outlasts restless intensity.',
  'Each ordinary day is a quiet canvas waiting for gentle intention.',
  'Do less with greater presence, and let the rhythm carry you.',
  'Even ten unhurried minutes can anchor the tone of an evening.',
  'Progress rarely announces itself — it gathers in quiet daily returns.',
];

export function Dashboard({ onNavigate }) {
  const {
    habits,
    habitSnapshots,
    habitCompletions,
    tasks,
    journalEntries,
    timeBlocks,
    pomodoroSessions,
    pomodoroTimerState,
    liveRemainingSeconds,
    todayKey,
    preferences,
    updatePreferences,
    addHabit,
    toggleHabitCompletion,
    addTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    launchFocusSession,
  } = useDaymark();

  const [showQuickHabit, setShowQuickHabit] = useState(false);
  const [showQuickTask, setShowQuickTask] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const todayBlocks = useMemo(() => getBlocksForDate(timeBlocks, todayKey), [timeBlocks, todayKey]);
  const scheduleSummary = useMemo(() => computeDailyScheduleSummary(todayBlocks), [todayBlocks]);
  const upcomingTodayBlocks = useMemo(() => {
    const nowMin = getCurrentMinutesOfDay(now);
    const activeAndUpcoming = todayBlocks.filter(
      (b) => b.status === 'planned' && timeStringToMinutes(b.endTime) > nowMin
    );
    return (activeAndUpcoming.length > 0 ? activeAndUpcoming : todayBlocks).slice(0, 3);
  }, [todayBlocks, now]);

  const focusStats = useMemo(
    () => getFocusStatistics(pomodoroSessions, tasks, todayKey),
    [pomodoroSessions, tasks, todayKey]
  );

  const timerIsActive =
    pomodoroTimerState.status === 'running' || pomodoroTimerState.status === 'paused';

  const daySummary = useMemo(
    () =>
      getDaySummary(
        todayKey,
        { habits, habitSnapshots, habitCompletions, tasks, journalEntries },
        todayKey
      ),
    [todayKey, habits, habitSnapshots, habitCompletions, tasks, journalEntries]
  );

  const todayTasksSorted = useMemo(() => sortTasks(daySummary.dayTasks), [daySummary.dayTasks]);

  const todayJournal = journalEntries[todayKey]?.content?.trim() || '';
  const pendingCount = daySummary.totalApplicable - daySummary.totalCompleted;

  // Deterministic daily default quote + user-rotatable index
  const quoteIndex = (preferences.lastQuoteIndex ?? 0) % QUOTES.length;
  const activeQuote = QUOTES[quoteIndex];

  const handleCycleQuote = () => {
    updatePreferences({ lastQuoteIndex: (quoteIndex + 1) % QUOTES.length });
  };

  const greetingText = `${getTimeGreeting()}.`;

  return (
    <div className="dashboard-page fade-in">
      {/* A. Welcome Section */}
      <section className="dm-card welcome-banner" aria-label="Welcome">
        <div className="welcome-content">
          <div className="welcome-date-line">
            <span className="welcome-dot" aria-hidden="true" />
            <span>{formatDisplayDate(todayKey, 'EEEE, MMMM d, yyyy')}</span>
          </div>
          <h1 className="welcome-heading">Hello, there. {greetingText}</h1>
          <div className="welcome-quote-row">
            <p className="welcome-quote font-italic-quote">“{activeQuote}”</p>
            <button
              type="button"
              className="dm-icon-btn quote-cycle-btn"
              onClick={handleCycleQuote}
              aria-label="Show another reflection quote"
              title="Next quote"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        <div className="welcome-ornament" aria-hidden="true">
          <svg width="108" height="108" viewBox="0 0 108 108" fill="none">
            <circle cx="54" cy="54" r="44" stroke="var(--lavender-deep)" strokeWidth="1" strokeDasharray="3 5" opacity="0.45" />
            <path
              d="M54 18C54 38 70 54 90 54C70 54 54 70 54 90C54 70 38 54 18 54C38 54 54 38 54 18Z"
              fill="rgba(255, 252, 255, 0.55)"
              stroke="var(--lavender-deep)"
              strokeWidth="1.2"
              opacity="0.78"
            />
            <circle cx="54" cy="54" r="5" fill="var(--cherry-deep)" opacity="0.85" />
            <circle cx="77" cy="31" r="2.8" fill="var(--sage-deep)" opacity="0.95" />
          </svg>
        </div>
      </section>

      {/* B. Daily Overview */}
      <section className="dm-card overview-card" aria-label="Today's overview">
        <div className="overview-left">
          <ProgressRing
            percentage={daySummary.percentage}
            empty={daySummary.totalApplicable === 0}
            size={98}
            strokeWidth={8}
          />
          <div className="overview-copy">
            <span className="overview-eyebrow">Daily Overview</span>
            <h2 className="overview-title">
              {daySummary.totalApplicable === 0
                ? 'A quiet slate for today'
                : daySummary.percentage === 100
                ? 'Everything scheduled today is complete'
                : `${daySummary.totalCompleted} of ${daySummary.totalApplicable} items completed`}
            </h2>
            <p className="overview-subtitle">
              {daySummary.totalApplicable === 0
                ? 'Add a habit or task below to begin tracking today.'
                : `Habits ${daySummary.completedHabitsCount}/${daySummary.scheduledHabitsCount} · Tasks ${daySummary.completedTasksCount}/${daySummary.tasksCount}`}
            </p>
          </div>
        </div>

        <div className="overview-metrics">
          <div className="overview-stat-pill completed">
            <span className="overview-stat-num">{daySummary.totalCompleted}</span>
            <span className="overview-stat-lbl">Completed</span>
          </div>
          <div className="overview-stat-pill pending">
            <span className="overview-stat-num">{pendingCount}</span>
            <span className="overview-stat-lbl">Pending</span>
          </div>
        </div>
      </section>

      {/* Main 2-column grid: Habits + Tasks */}
      <div className="dashboard-main-grid">
        {/* C. Today's Habits */}
        <section className="dm-card dashboard-panel" aria-label="Today's habits">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Today&apos;s Habits</h2>
              <p className="panel-subtitle">
                {daySummary.scheduledHabitsCount === 0
                  ? 'No habits scheduled today'
                  : `${daySummary.completedHabitsCount} of ${daySummary.scheduledHabitsCount} completed`}
              </p>
            </div>
            <div className="panel-header-actions">
              <button
                type="button"
                className="dm-btn dm-btn-secondary dm-btn-sm"
                onClick={() => setShowQuickHabit((v) => !v)}
              >
                <Plus size={14} />
                <span>{showQuickHabit ? 'Close' : 'Add Habit'}</span>
              </button>
              <button
                type="button"
                className="dm-btn dm-btn-ghost dm-btn-sm"
                onClick={() => onNavigate('habits')}
              >
                <span>All</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {showQuickHabit && (
            <div className="quick-inline-box fade-in">
              <HabitForm
                onSubmit={(payload) => {
                  addHabit(payload);
                  setShowQuickHabit(false);
                }}
                onCancel={() => setShowQuickHabit(false)}
              />
            </div>
          )}

          {daySummary.scheduledHabits.length === 0 ? (
            <div className="dm-empty-state">
              <p className="dm-empty-state-title">No habits scheduled for today</p>
              <p className="dm-empty-state-text">
                Create a habit scheduled for today, or review your full habit schedule.
              </p>
              {!showQuickHabit && (
                <button
                  type="button"
                  className="dm-btn dm-btn-secondary dm-btn-sm"
                  onClick={() => setShowQuickHabit(true)}
                >
                  <Plus size={14} />
                  <span>Quick Add Habit</span>
                </button>
              )}
            </div>
          ) : (
            <div className="dashboard-habit-list">
              {daySummary.scheduledHabits.map((habit) => {
                const done = daySummary.completedHabitIds.has(habit.id);
                return (
                  <div
                    key={habit.id}
                    className={`dashboard-habit-item ${done ? 'completed' : ''}`}
                  >
                    <button
                      type="button"
                      className={`dm-checkbox ${done ? 'checked' : ''}`}
                      onClick={() => toggleHabitCompletion(habit.id, todayKey)}
                      aria-label={
                        done ? `Undo "${habit.name}" completion` : `Complete "${habit.name}"`
                      }
                      aria-pressed={done}
                    >
                      {done && <Check size={13} strokeWidth={2.6} />}
                    </button>
                    <span className={`dashboard-habit-name ${done ? 'done' : ''}`}>
                      {habit.name}
                    </span>
                    {habit.category && (
                      <span className="dm-pill dm-pill-lavender">{habit.category}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* D. Today's Tasks */}
        <section className="dm-card dashboard-panel" aria-label="Today's tasks">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Today&apos;s Tasks</h2>
              <p className="panel-subtitle">
                {daySummary.tasksCount === 0
                  ? 'No tasks assigned to today'
                  : `${daySummary.completedTasksCount} of ${daySummary.tasksCount} completed`}
              </p>
            </div>
            <div className="panel-header-actions">
              <button
                type="button"
                className="dm-btn dm-btn-secondary dm-btn-sm"
                onClick={() => setShowQuickTask((v) => !v)}
              >
                <Plus size={14} />
                <span>{showQuickTask ? 'Close' : 'Add Task'}</span>
              </button>
              <button
                type="button"
                className="dm-btn dm-btn-ghost dm-btn-sm"
                onClick={() => onNavigate('tasks')}
              >
                <span>All</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {showQuickTask && (
            <div className="quick-inline-box fade-in">
              <TaskForm
                compact
                defaultDate={todayKey}
                onSubmit={(payload) => {
                  addTask(payload);
                  setShowQuickTask(false);
                }}
                onCancel={() => setShowQuickTask(false)}
              />
            </div>
          )}

          {todayTasksSorted.length === 0 ? (
            <div className="dm-empty-state">
              <p className="dm-empty-state-title">Nothing on today&apos;s task list</p>
              <p className="dm-empty-state-text">
                Add a task for today or view upcoming tasks on your Tasks page.
              </p>
              {!showQuickTask && (
                <button
                  type="button"
                  className="dm-btn dm-btn-secondary dm-btn-sm"
                  onClick={() => setShowQuickTask(true)}
                >
                  <Plus size={14} />
                  <span>Quick Add Task</span>
                </button>
              )}
            </div>
          ) : (
            <div className="dashboard-task-list">
              {todayTasksSorted.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={toggleTaskCompletion}
                  onUpdate={updateTask}
                  onDelete={(t) => setTaskToDelete(t)}
                  showDueDate={false}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Today's Schedule & Focus Summary Previews */}
      <div className="dashboard-planner-focus-grid">
        {/* Today's Schedule */}
        <section className="dm-card schedule-preview-card" aria-label="Today's schedule">
          <div className="panel-header">
            <div>
              <span className="schedule-preview-eyebrow">
                <CalendarClock size={13} />
                <span>Today&apos;s Schedule</span>
              </span>
              <h2 className="panel-title">Time Blocks</h2>
              <p className="panel-subtitle">
                {scheduleSummary.scheduledCount === 0
                  ? 'No blocks scheduled today'
                  : `${scheduleSummary.completedCount} completed · ${scheduleSummary.remainingCount} remaining`}
              </p>
            </div>
            <button
              type="button"
              className="dm-btn dm-btn-ghost dm-btn-sm"
              onClick={() => onNavigate('planner')}
            >
              <span>Daily Planner</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {upcomingTodayBlocks.length === 0 ? (
            <div className="dm-empty-state">
              <p className="dm-empty-state-title">Open timeline today</p>
              <p className="dm-empty-state-text">
                Reserve dedicated blocks on your Daily Planner to pace your day calmly.
              </p>
              <button
                type="button"
                className="dm-btn dm-btn-secondary dm-btn-sm"
                onClick={() => onNavigate('planner')}
              >
                <Plus size={14} />
                <span>Plan Today</span>
              </button>
            </div>
          ) : (
            <div className="schedule-preview-list">
              {upcomingTodayBlocks.map((block) => {
                const isLive = isBlockCurrentlyActive(block, todayKey, now);
                return (
                  <div
                    key={block.id}
                    className={`schedule-preview-item block-color-${block.colorKey} ${
                      isLive ? 'is-live' : ''
                    } ${block.status === 'completed' ? 'done' : ''}`}
                  >
                    <div className="schedule-preview-time">
                      {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                    </div>
                    <div className="schedule-preview-main">
                      <span className="schedule-preview-title">{block.title}</span>
                      <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                        {isLive && <span className="dm-pill dm-pill-cherry">Active Now</span>}
                        {block.status === 'completed' && (
                          <span className="dm-pill dm-pill-forest">Done</span>
                        )}
                        <span className="dm-pill dm-pill-neutral">{block.category}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Focus Summary */}
        <section className="dm-card focus-preview-card" aria-label="Focus summary">
          <div className="panel-header">
            <div>
              <span className="focus-preview-eyebrow">
                <Timer size={13} />
                <span>Pomodoro Focus</span>
              </span>
              <h2 className="panel-title">Focus Summary</h2>
            </div>
            <button
              type="button"
              className="dm-btn dm-btn-ghost dm-btn-sm"
              onClick={() => onNavigate('focus')}
            >
              <span>Open Timer</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="focus-preview-metrics">
            <div className="focus-preview-stat lavender">
              <span className="focus-preview-val">{focusStats.todaySessions}</span>
              <span className="focus-preview-lbl">
                {focusStats.todaySessions === 1 ? 'Session today' : 'Sessions today'}
              </span>
            </div>
            <div className="focus-preview-stat sage">
              <span className="focus-preview-val">
                {formatDurationMinutes(focusStats.todayMinutes)}
              </span>
              <span className="focus-preview-lbl">Focused today</span>
            </div>
          </div>

          {timerIsActive ? (
            <div className="focus-preview-live-box">
              <div>
                <div className="focus-preview-live-label">
                  {getModeLabel(pomodoroTimerState.mode)} ·{' '}
                  {pomodoroTimerState.status === 'running' ? 'Running' : 'Paused'}
                </div>
                <div className="focus-preview-live-time">
                  {formatCountdown(liveRemainingSeconds)}
                </div>
              </div>
              <button
                type="button"
                className="dm-btn dm-btn-primary dm-btn-sm"
                onClick={() => onNavigate('focus')}
              >
                <span>View Timer</span>
                <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <div className="focus-preview-footer">
              <span className="journal-preview-words">
                Ready for a calm, uninterrupted session
              </span>
              <button
                type="button"
                className="dm-btn dm-btn-primary dm-btn-sm"
                onClick={() => {
                  launchFocusSession({ autoStart: true });
                  onNavigate('focus');
                }}
              >
                <Play size={14} />
                <span>Start Focus Session</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Bottom 2-column grid: Journal Preview + Weekly Progress Preview */}
      <div className="dashboard-bottom-grid">
        {/* E. Daily Journal Preview */}
        <section className="dm-card journal-preview-card" aria-label="Daily journal preview">
          <div className="panel-header">
            <div>
              <span className="journal-preview-eyebrow">
                <BookOpen size={13} />
                <span>Daily Journal</span>
              </span>
              <h2 className="panel-title">Today&apos;s Page</h2>
            </div>
          </div>

          <div className="journal-preview-body">
            {todayJournal ? (
              <p className="journal-preview-excerpt">
                {todayJournal.slice(0, 260)}
                {todayJournal.length > 260 ? '…' : ''}
              </p>
            ) : (
              <p className="journal-preview-placeholder font-italic-quote">
                “What&apos;s on your mind today? Open your journal to capture a few quiet lines.”
              </p>
            )}
          </div>

          <div className="journal-preview-footer">
            <span className="journal-preview-words">
              {todayJournal
                ? `${todayJournal.split(/\s+/).length} words written today`
                : 'No entry written yet'}
            </span>
            <button
              type="button"
              className="dm-btn dm-btn-primary dm-btn-sm"
              onClick={() => onNavigate('journal')}
            >
              <span>{todayJournal ? 'Open Journal' : "Write Today's Entry"}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* F. Weekly Progress Preview */}
        <WeeklyProgressChart
          compact
          headerAction={
            <button
              type="button"
              className="dm-btn dm-btn-ghost dm-btn-sm"
              onClick={() => onNavigate('statistics')}
            >
              <span>Full Stats</span>
              <ArrowRight size={14} />
            </button>
          }
        />
      </div>

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete task?"
        message={
          taskToDelete
            ? `Are you sure you want to delete "${taskToDelete.title}"?`
            : ''
        }
        confirmLabel="Delete Task"
        tone="danger"
        onConfirm={() => {
          if (taskToDelete) {
            deleteTask(taskToDelete.id);
            setTaskToDelete(null);
          }
        }}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
