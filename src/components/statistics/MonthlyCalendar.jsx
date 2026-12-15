import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, BookOpen, CheckCircle2, Circle } from 'lucide-react';
import { useDaymark } from '../../context/DaymarkContext';
import { getDaySummary, getMonthlyCalendarData } from '../../utils/calculations';
import {
  CALENDAR_WEEKDAY_HEADERS,
  formatDisplayDate,
  shiftMonthKey,
} from '../../utils/dateUtils';
import './Statistics.css';

function getDayIntensityClass(cell) {
  if (!cell) return 'empty';
  if (cell.isFuture) return 'future';
  if (cell.percentage === null) return 'no-activity';
  if (cell.percentage === 0) return 'level-0';
  if (cell.percentage <= 25) return 'level-1';
  if (cell.percentage <= 50) return 'level-2';
  if (cell.percentage <= 75) return 'level-3';
  return 'level-4';
}

export function MonthlyCalendar({ selectedDate, onSelectDate }) {
  const { habits, habitSnapshots, habitCompletions, tasks, journalEntries, todayKey } = useDaymark();
  const [monthKey, setMonthKey] = useState(todayKey);

  const cells = useMemo(
    () =>
      getMonthlyCalendarData(
        monthKey,
        { habits, habitSnapshots, habitCompletions, tasks, journalEntries },
        todayKey
      ),
    [monthKey, habits, habitSnapshots, habitCompletions, tasks, journalEntries, todayKey]
  );

  const activeDate = selectedDate || todayKey;
  const selectedSummary = useMemo(
    () =>
      getDaySummary(
        activeDate,
        { habits, habitSnapshots, habitCompletions, tasks, journalEntries },
        todayKey
      ),
    [activeDate, habits, habitSnapshots, habitCompletions, tasks, journalEntries, todayKey]
  );

  const monthTitle = formatDisplayDate(monthKey, 'MMMM yyyy');

  return (
    <section className="dm-card stats-calendar-card" aria-label="Monthly consistency calendar">
      <div className="stats-card-header">
        <div>
          <h2 className="stats-card-title">Monthly Consistency</h2>
          <p className="stats-card-subtitle">{monthTitle}</p>
        </div>

        <div className="stats-header-controls">
          {monthKey.slice(0, 7) !== todayKey.slice(0, 7) && (
            <button
              type="button"
              className="dm-btn dm-btn-ghost dm-btn-sm"
              onClick={() => {
                setMonthKey(todayKey);
                onSelectDate?.(todayKey);
              }}
            >
              Today
            </button>
          )}
          <div className="week-nav-group">
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => setMonthKey((k) => shiftMonthKey(k, -1))}
              aria-label="Previous month"
              title="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => setMonthKey((k) => shiftMonthKey(k, 1))}
              aria-label="Next month"
              title="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="calendar-layout">
        <div className="calendar-grid-section">
          <div className="calendar-weekdays">
            {CALENDAR_WEEKDAY_HEADERS.map((d) => (
              <div key={d} className="calendar-weekday-header">
                {d}
              </div>
            ))}
          </div>

          <div className="calendar-grid" role="grid" aria-label={monthTitle}>
            {cells.map((cell, index) => {
              if (!cell) {
                return <div key={`pad-${index}`} className="calendar-cell pad" aria-hidden="true" />;
              }

              const intensityClass = getDayIntensityClass(cell);
              const isSelected = cell.dateKey === activeDate;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate?.(cell.dateKey)}
                  className={`calendar-cell ${intensityClass} ${isSelected ? 'selected' : ''} ${
                    cell.isToday ? 'today' : ''
                  }`}
                  aria-label={`${formatDisplayDate(cell.dateKey, 'MMMM d, yyyy')}: ${
                    cell.isFuture
                      ? 'Upcoming day'
                      : cell.percentage === null
                      ? 'No scheduled items'
                      : `${cell.percentage}% completed`
                  }`}
                  aria-pressed={isSelected}
                >
                  <span className="calendar-day-num">{cell.dayNumber}</span>
                  {!cell.isFuture && cell.percentage !== null && (
                    <span className="calendar-day-pct">{cell.percentage}%</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="calendar-legend" aria-label="Completion colour legend">
            <span className="legend-label">0% / Neutral</span>
            <span className="legend-swatch level-0" title="0% or no activity" />
            <span className="legend-swatch level-1" title="1–25%" />
            <span className="legend-swatch level-2" title="26–50%" />
            <span className="legend-swatch level-3" title="51–75%" />
            <span className="legend-swatch level-4" title="76–100%" />
            <span className="legend-label">76–100%</span>
          </div>
        </div>

        <aside className="calendar-detail-panel" aria-label="Selected day details">
          <div className="detail-date-eyebrow">
            {selectedSummary.isToday
              ? 'Today'
              : selectedSummary.isFuture
              ? 'Upcoming'
              : 'Selected Day'}
          </div>
          <h3 className="detail-date-title">
            {formatDisplayDate(activeDate, 'EEE, MMM d, yyyy')}
          </h3>

          {selectedSummary.isFuture ? (
            <p className="detail-empty-note">
              Future date — scheduled habits and tasks are shown as upcoming and are never marked missed.
            </p>
          ) : selectedSummary.totalApplicable === 0 ? (
            <p className="detail-empty-note">No habits or tasks recorded for this date.</p>
          ) : (
            <div className="detail-score-box">
              <div className="detail-score-num">{selectedSummary.percentage}%</div>
              <div className="detail-score-meta">
                {selectedSummary.totalCompleted} of {selectedSummary.totalApplicable} items completed
              </div>
            </div>
          )}

          <div className="detail-counts-grid">
            <div className="detail-count-chip">
              <span className="detail-count-label">Habits</span>
              <span className="detail-count-val">
                {selectedSummary.completedHabitsCount}/{selectedSummary.scheduledHabitsCount}
              </span>
            </div>
            <div className="detail-count-chip">
              <span className="detail-count-label">Tasks</span>
              <span className="detail-count-val">
                {selectedSummary.completedTasksCount}/{selectedSummary.tasksCount}
              </span>
            </div>
          </div>

          {selectedSummary.scheduledHabits.length > 0 && (
            <div className="detail-list-group">
              <div className="detail-list-heading">Habits</div>
              {selectedSummary.scheduledHabits.map((h) => {
                const done = selectedSummary.completedHabitIds.has(h.id);
                return (
                  <div key={h.id} className="detail-item-row">
                    {done ? (
                      <CheckCircle2 size={14} className="icon-done" />
                    ) : (
                      <Circle size={14} className="icon-pending" />
                    )}
                    <span className={done ? 'done' : ''}>{h.name}</span>
                  </div>
                );
              })}
            </div>
          )}

          {selectedSummary.dayTasks.length > 0 && (
            <div className="detail-list-group">
              <div className="detail-list-heading">Tasks</div>
              {selectedSummary.dayTasks.map((t) => (
                <div key={t.id} className="detail-item-row">
                  {t.completed ? (
                    <CheckCircle2 size={14} className="icon-done" />
                  ) : (
                    <Circle size={14} className="icon-pending" />
                  )}
                  <span className={t.completed ? 'done' : ''}>{t.title}</span>
                </div>
              ))}
            </div>
          )}

          {selectedSummary.hasJournal && (
            <div className="detail-journal-tag">
              <BookOpen size={13} />
              <span>Journal entry recorded</span>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
