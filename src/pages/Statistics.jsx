import React, { useMemo, useState } from 'react';
import { useDaymark } from '../context/DaymarkContext';
import { getOverallStatistics } from '../utils/calculations';
import { WeeklyProgressChart } from '../components/statistics/WeeklyProgressChart';
import { MonthlyCalendar } from '../components/statistics/MonthlyCalendar';
import '../components/statistics/Statistics.css';

const TIME_WINDOWS = [
  { id: '7d', label: 'Last 7 Days', days: 7 },
  { id: '30d', label: 'Last 30 Days', days: 30 },
  { id: 'all', label: 'All Time', days: null },
];

export function Statistics() {
  const { habits, habitSnapshots, habitCompletions, tasks, todayKey } = useDaymark();
  const [windowId, setWindowId] = useState('30d');
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const activeWindow = TIME_WINDOWS.find((w) => w.id === windowId) || TIME_WINDOWS[1];

  const stats = useMemo(
    () =>
      getOverallStatistics(
        { habits, habitSnapshots, habitCompletions, tasks },
        activeWindow.days,
        todayKey
      ),
    [habits, habitSnapshots, habitCompletions, tasks, activeWindow.days, todayKey]
  );

  return (
    <div className="statistics-page fade-in">
      <header className="page-header">
        <div>
          <h1 className="page-title">Statistics</h1>
          <p className="page-subtitle">
            Every number reflects your recorded habits and tasks — calm insight without clutter.
          </p>
        </div>

        <div className="stats-window-filters" role="tablist" aria-label="Statistics time range">
          {TIME_WINDOWS.map((w) => (
            <button
              key={w.id}
              type="button"
              role="tab"
              aria-selected={windowId === w.id}
              className={`filter-tab ${windowId === w.id ? 'active' : ''}`}
              onClick={() => setWindowId(w.id)}
            >
              {w.label}
            </button>
          ))}
        </div>
      </header>

      <section className="stats-kpi-grid" aria-label="Summary metrics">
        <div className="dm-card stats-kpi-card">
          <span className="stats-kpi-label">Habit Consistency</span>
          <span className="stats-kpi-value forest">
            {stats.habitConsistencyRate === null ? '—' : `${stats.habitConsistencyRate}%`}
          </span>
          <span className="stats-kpi-hint">
            {stats.totalCompletedHabitOccurrences} of {stats.totalScheduledHabitOccurrences} scheduled
          </span>
        </div>

        <div className="dm-card stats-kpi-card">
          <span className="stats-kpi-label">Habits Completed</span>
          <span className="stats-kpi-value lavender">{stats.totalCompletedHabitOccurrences}</span>
          <span className="stats-kpi-hint">Total habit check-ins ({activeWindow.label.toLowerCase()})</span>
        </div>

        <div className="dm-card stats-kpi-card">
          <span className="stats-kpi-label">Tasks Completed</span>
          <span className="stats-kpi-value forest">{stats.completedTasks}</span>
          <span className="stats-kpi-hint">
            {stats.totalTasks > 0
              ? `${stats.taskCompletionRate}% of ${stats.totalTasks} tasks`
              : 'No tasks in this range'}
          </span>
        </div>

        <div className="dm-card stats-kpi-card">
          <span className="stats-kpi-label">Pending Tasks</span>
          <span className="stats-kpi-value">{stats.pendingTasks}</span>
          <span className="stats-kpi-hint">Remaining within selected range</span>
        </div>
      </section>

      <WeeklyProgressChart selectedDateKey={selectedDate} onSelectDate={setSelectedDate} />

      <MonthlyCalendar selectedDate={selectedDate} onSelectDate={setSelectedDate} />

      <div className="stats-bottom-grid">
        <section className="dm-card stats-breakdown-card" aria-label="Individual habit statistics">
          <div className="stats-card-header" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="stats-card-title">Habit Breakdown</h2>
              <p className="stats-card-subtitle">Completion rate per habit ({activeWindow.label})</p>
            </div>
          </div>

          {stats.perHabitStats.length === 0 ? (
            <div className="dm-empty-state">
              <p className="dm-empty-state-text" style={{ marginBottom: 0 }}>
                Create habits to track individual consistency over time.
              </p>
            </div>
          ) : (
            <div className="habit-stat-list">
              {stats.perHabitStats.map((item) => (
                <div key={item.id} className="habit-stat-row">
                  <div className="habit-stat-top">
                    <div className="habit-stat-name-wrap">
                      <span className="habit-stat-name">{item.name}</span>
                      {item.category && <span className="dm-pill dm-pill-lavender">{item.category}</span>}
                      {item.isArchived && <span className="dm-pill dm-pill-neutral">Archived</span>}
                    </div>
                    <span className="habit-stat-nums">
                      {item.rate === null ? '—' : `${item.rate}%`} ({item.completedCount}/
                      {item.scheduledCount})
                    </span>
                  </div>
                  <div className="habit-stat-bar-track">
                    <div
                      className={`habit-stat-bar-fill ${(item.rate ?? 0) >= 75 ? 'high' : ''}`}
                      style={{ width: `${item.rate ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dm-card stats-breakdown-card" aria-label="Task completion statistics">
          <div className="stats-card-header" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="stats-card-title">Task Summary</h2>
              <p className="stats-card-subtitle">{activeWindow.label}</p>
            </div>
          </div>

          <div className="task-stats-rows">
            <div className="task-stat-line">
              <span className="task-stat-line-label">Completion Rate</span>
              <span className="task-stat-line-val" style={{ color: 'var(--forest-sage)' }}>
                {stats.taskCompletionRate === null ? '—' : `${stats.taskCompletionRate}%`}
              </span>
            </div>
            <div className="task-stat-line">
              <span className="task-stat-line-label">Total Completed Tasks</span>
              <span className="task-stat-line-val">{stats.completedTasks}</span>
            </div>
            <div className="task-stat-line">
              <span className="task-stat-line-label">Pending Tasks</span>
              <span className="task-stat-line-val">{stats.pendingTasks}</span>
            </div>
            <div className="task-stat-line">
              <span className="task-stat-line-label">Total Tasks in Range</span>
              <span className="task-stat-line-val">{stats.totalTasks}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
