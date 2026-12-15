import React, { useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  CheckSquare,
  CalendarClock,
  X,
  Clock,
} from 'lucide-react';
import { format } from 'date-fns';
import { usePomodoro } from '../hooks/usePomodoro';
import { formatCountdown, getModeLabel } from '../utils/pomodoroUtils';
import { formatDurationMinutes } from '../utils/timeBlockUtils';
import { formatDisplayDate } from '../utils/dateUtils';
import { sortTasks } from '../hooks/useTasks';
import { useDaymark } from '../context/DaymarkContext';
import { PomodoroSettingsPanel } from '../components/focus/PomodoroSettingsPanel';
import '../components/focus/Focus.css';

export function Focus() {
  const { tasks } = useDaymark();
  const {
    settings,
    sessions,
    timerState,
    remainingSeconds,
    focusStats,
    selectedTask,
    selectedTaskStats,
    selectedTimeBlock,
    todayKey,
    updateSettings,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    skipTimerSession,
    setTimerMode,
    setTimerContext,
  } = usePomodoro();

  const [showSettings, setShowSettings] = useState(false);

  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks]);

  const totalSec = Math.max(1, timerState.durationSeconds || 1);
  const progressRatio = Math.max(0, Math.min(1, 1 - remainingSeconds / totalSec));
  const ringSize = 264;
  const strokeWidth = 10;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const isRunning = timerState.status === 'running';
  const isPaused = timerState.status === 'paused';

  const cycleTotal = settings.longBreaksEnabled ? settings.longBreakInterval : 4;
  const cycleFilled = Math.min(cycleTotal, timerState.completedFocusInCycle || 0);

  const recentSessions = useMemo(() => sessions.slice(0, 8), [sessions]);

  const activeBlockTitle =
    selectedTimeBlock?.title || timerState.linkedTimeBlockTitle || '';

  const ringStrokeColors =
    timerState.mode === 'shortBreak'
      ? ['#9EC69D', '#9BC5DF']
      : timerState.mode === 'longBreak'
      ? ['#DF9DAE', '#EEBA9A']
      : ['#B294DC', '#8CB98B'];

  return (
    <div className="focus-page fade-in">
      <header className="page-header">
        <div>
          <h1 className="page-title">Focus Timer</h1>
          <p className="page-subtitle">
            Steady, unhurried Pomodoro sessions anchored to your tasks and daily schedule.
          </p>
        </div>

        <button
          type="button"
          className="dm-btn dm-btn-secondary"
          onClick={() => setShowSettings((prev) => !prev)}
          aria-expanded={showSettings}
        >
          <SlidersHorizontal size={16} />
          <span>{showSettings ? 'Close Settings' : 'Timer Settings'}</span>
        </button>
      </header>

      {showSettings && (
        <PomodoroSettingsPanel
          settings={settings}
          onSave={updateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      <div className="focus-layout">
        {/* Left: Prominent Countdown Card */}
        <section
          className={`dm-card focus-timer-card mode-${timerState.mode}`}
          aria-label="Pomodoro timer"
        >
          <div className="focus-mode-tabs" role="tablist" aria-label="Timer session mode">
            {[
              { id: 'focus', label: 'Focus' },
              { id: 'shortBreak', label: 'Short Break' },
              ...(settings.longBreaksEnabled ? [{ id: 'longBreak', label: 'Long Break' }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={timerState.mode === tab.id}
                disabled={isRunning}
                title={isRunning ? 'Pause or reset to switch modes' : undefined}
                className={`focus-mode-tab mode-${tab.id} ${
                  timerState.mode === tab.id ? 'active' : ''
                }`}
                onClick={() => setTimerMode(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="focus-ring-wrap">
            <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} aria-hidden="true">
              <defs>
                <linearGradient id="pomodoro-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={ringStrokeColors[0]} />
                  <stop offset="100%" stopColor={ringStrokeColors[1]} />
                </linearGradient>
              </defs>
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="rgba(255, 252, 255, 0.72)"
                stroke="var(--border-color)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="url(#pomodoro-ring-grad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                style={{ transition: 'stroke-dashoffset 320ms linear' }}
              />
            </svg>

            <div className="focus-ring-center">
              <span className="focus-session-eyebrow">{getModeLabel(timerState.mode)}</span>
              <div className="focus-countdown-text" aria-live="off">
                {formatCountdown(remainingSeconds)}
              </div>
              <span className="focus-status-caption">
                {isRunning
                  ? 'In progress'
                  : isPaused
                  ? 'Paused'
                  : 'Ready to begin'}
              </span>
            </div>
          </div>

          {(selectedTask || activeBlockTitle) && (
            <div className="focus-active-context">
              {activeBlockTitle && (
                <span className="focus-context-chip">
                  <CalendarClock size={14} style={{ color: 'var(--lavender-ink)' }} />
                  <span>Block: {activeBlockTitle}</span>
                  {!isRunning && (
                    <button
                      type="button"
                      className="dm-icon-btn"
                      style={{ width: 20, height: 20 }}
                      aria-label="Detach time block"
                      onClick={() =>
                        setTimerContext({
                          linkedTaskId: timerState.linkedTaskId,
                          linkedTimeBlockId: null,
                          linkedTimeBlockTitle: '',
                        })
                      }
                    >
                      <X size={12} />
                    </button>
                  )}
                </span>
              )}
              {selectedTask && (
                <span className="focus-context-chip">
                  <CheckSquare size={14} style={{ color: 'var(--sage-ink)' }} />
                  <span>Task: {selectedTask.title}</span>
                </span>
              )}
            </div>
          )}

          <div className="focus-controls-row">
            {!isRunning && !isPaused && (
              <button
                type="button"
                className="dm-btn dm-btn-primary focus-primary-btn"
                onClick={startTimer}
              >
                <Play size={16} />
                <span>Start</span>
              </button>
            )}

            {isRunning && (
              <button
                type="button"
                className="dm-btn dm-btn-primary focus-primary-btn"
                onClick={pauseTimer}
              >
                <Pause size={16} />
                <span>Pause</span>
              </button>
            )}

            {isPaused && (
              <button
                type="button"
                className="dm-btn dm-btn-forest focus-primary-btn"
                onClick={resumeTimer}
              >
                <Play size={16} />
                <span>Resume</span>
              </button>
            )}

            <button
              type="button"
              className="dm-btn dm-btn-secondary"
              onClick={resetTimer}
              disabled={timerState.status === 'idle' && remainingSeconds === timerState.durationSeconds}
            >
              <RotateCcw size={15} />
              <span>Reset</span>
            </button>

            <button
              type="button"
              className="dm-btn dm-btn-ghost"
              onClick={skipTimerSession}
            >
              <SkipForward size={15} />
              <span>Skip</span>
            </button>
          </div>

          <div className="focus-cycle-bar" aria-label="Pomodoro cycle progress">
            <div className="focus-cycle-dots">
              {Array.from({ length: cycleTotal }, (_, idx) => (
                <span
                  key={idx}
                  className={`focus-cycle-dot ${idx < cycleFilled ? 'done' : ''}`}
                />
              ))}
            </div>
            <span className="focus-cycle-label">
              {settings.longBreaksEnabled
                ? `Cycle ${cycleFilled} of ${cycleTotal} before long break · ${focusStats.todaySessions} completed today`
                : `${focusStats.todaySessions} focus ${
                    focusStats.todaySessions === 1 ? 'session' : 'sessions'
                  } completed today`}
            </span>
          </div>
        </section>

        {/* Right: Task Association & Focus Statistics */}
        <div className="focus-side-col">
          <section className="dm-card focus-task-card" aria-label="Task focus association">
            <div>
              <h2 className="focus-card-title">Focus Intention</h2>
              <p className="focus-card-sub">
                Optionally link a task to track dedicated focus time, or start freely.
              </p>
            </div>

            <div>
              <label className="dm-label" htmlFor="focus-task-select">
                Linked Task
              </label>
              <select
                id="focus-task-select"
                className="dm-select"
                value={timerState.linkedTaskId || ''}
                onChange={(e) =>
                  setTimerContext({
                    linkedTaskId: e.target.value || null,
                    linkedTimeBlockId: timerState.linkedTimeBlockId,
                    linkedTimeBlockTitle: timerState.linkedTimeBlockTitle,
                  })
                }
              >
                <option value="">Free focus (no task selected)</option>
                {sortedTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.completed ? '✓ ' : ''}
                    {t.title}
                    {t.dueDate === todayKey ? ' (Today)' : ` (${t.dueDate})`}
                  </option>
                ))}
              </select>
            </div>

            {selectedTask ? (
              <div className="focus-selected-task-meta">
                <span className="focus-selected-task-name">{selectedTask.title}</span>
                <div className="focus-selected-task-nums">
                  <span>
                    <strong>{selectedTaskStats.sessionCount}</strong>{' '}
                    {selectedTaskStats.sessionCount === 1 ? 'session' : 'sessions'} logged
                  </span>
                  <span>·</span>
                  <span>
                    <strong>{formatDurationMinutes(selectedTaskStats.totalMinutes)}</strong> focused
                  </span>
                </div>
              </div>
            ) : (
              <p className="focus-card-sub">
                Today&apos;s completed focus sessions: <strong>{focusStats.todaySessions}</strong>
              </p>
            )}
          </section>

          <section className="dm-card focus-stats-card" aria-label="Focus statistics">
            <div>
              <h2 className="focus-card-title">Focus Summary</h2>
              <p className="focus-card-sub">Calculated from your completed focus sessions.</p>
            </div>

            <div className="focus-stats-grid">
              <div className="focus-stat-box lavender">
                <span className="focus-stat-val">{focusStats.todaySessions}</span>
                <span className="focus-stat-lbl">Sessions today</span>
              </div>
              <div className="focus-stat-box sage">
                <span className="focus-stat-val">
                  {formatDurationMinutes(focusStats.todayMinutes)}
                </span>
                <span className="focus-stat-lbl">Focus time today</span>
              </div>
              <div className="focus-stat-box peach">
                <span className="focus-stat-val">{focusStats.weekSessions}</span>
                <span className="focus-stat-lbl">Sessions this week</span>
              </div>
              <div className="focus-stat-box sky">
                <span className="focus-stat-val">
                  {formatDurationMinutes(focusStats.weekMinutes)}
                </span>
                <span className="focus-stat-lbl">Focus time this week</span>
              </div>
            </div>

            <div className="focus-top-task-box">
              <span className="focus-top-task-eyebrow">Most Focused Task</span>
              {focusStats.mostFocusedTask ? (
                <>
                  <span className="focus-top-task-title">
                    {focusStats.mostFocusedTask.title}
                    {focusStats.mostFocusedTask.isDeleted ? ' (archived)' : ''}
                  </span>
                  <span className="focus-top-task-meta">
                    {focusStats.mostFocusedTask.sessionCount}{' '}
                    {focusStats.mostFocusedTask.sessionCount === 1 ? 'session' : 'sessions'} ·{' '}
                    {formatDurationMinutes(focusStats.mostFocusedTask.totalMinutes)} total
                  </span>
                </>
              ) : (
                <span className="focus-top-task-meta">
                  Complete a task-linked focus session to see your top focus area.
                </span>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Recent Focus History */}
      <section className="dm-card focus-history-card" aria-label="Recent focus sessions">
        <h2 className="focus-card-title">Recent Focus Sessions</h2>
        {recentSessions.length === 0 ? (
          <div className="dm-empty-state" style={{ marginTop: 12 }}>
            <p className="dm-empty-state-title">No completed sessions yet</p>
            <p className="dm-empty-state-text" style={{ marginBottom: 0 }}>
              Start your first focus timer above. Only completed focus sessions are logged here.
            </p>
          </div>
        ) : (
          <div className="focus-history-list">
            {recentSessions.map((session) => {
              const liveTask = session.taskId ? tasks.find((t) => t.id === session.taskId) : null;
              const taskLabel = liveTask?.title || session.taskTitleSnapshot;
              let timeStr = '';
              try {
                timeStr = format(new Date(session.completedAt), 'h:mm a');
              } catch {
                timeStr = '';
              }

              return (
                <div key={session.id} className="focus-history-row">
                  <div className="focus-history-main">
                    <span className="dm-pill dm-pill-forest">
                      <Clock size={12} />
                      {session.durationMinutes}m Focus
                    </span>
                    {taskLabel ? (
                      <span style={{ fontWeight: 500 }}>
                        {taskLabel}
                        {session.taskId && !liveTask ? ' (deleted)' : ''}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>Free focus session</span>
                    )}
                    {session.timeBlockTitleSnapshot && (
                      <span className="dm-pill dm-pill-lavender">
                        {session.timeBlockTitleSnapshot}
                      </span>
                    )}
                  </div>
                  <span className="focus-history-meta">
                    {session.date === todayKey
                      ? `Today${timeStr ? ` · ${timeStr}` : ''}`
                      : `${formatDisplayDate(session.date, 'MMM d')}${timeStr ? ` · ${timeStr}` : ''}`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
