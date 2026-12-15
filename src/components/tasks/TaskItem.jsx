import React, { useState } from 'react';
import { Check, Pencil, Trash2, Calendar, CalendarPlus, Timer } from 'lucide-react';
import { formatDisplayDate, getTodayKey } from '../../utils/dateUtils';
import { formatDurationMinutes } from '../../utils/timeBlockUtils';
import { TaskForm } from './TaskForm';
import './Tasks.css';

const PRIORITY_BADGE = {
  high: { label: 'High', className: 'dm-pill-cherry' },
  medium: { label: 'Medium', className: 'dm-pill-lavender' },
  low: { label: 'Low', className: 'dm-pill-peach' },
};

export function TaskItem({
  task,
  onToggle,
  onUpdate,
  onDelete,
  showDueDate = true,
  focusStats = null,
  blockCount = 0,
  onScheduleBlock = null,
  onStartFocus = null,
}) {
  const [editing, setEditing] = useState(false);
  const todayKey = getTodayKey();
  const priorityInfo = PRIORITY_BADGE[task.priority] || PRIORITY_BADGE.medium;

  if (editing) {
    return (
      <div className="dm-card task-edit-card fade-in">
        <TaskForm
          initialTask={task}
          onSubmit={(payload) => {
            onUpdate(task.id, payload);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const dueDateLabel =
    task.dueDate === todayKey ? 'Today' : formatDisplayDate(task.dueDate, 'MMM d, yyyy');

  return (
    <article className={`dm-card dm-card-interactive task-row-card ${task.completed ? 'completed' : ''}`}>
      <div className="task-row-left">
        <button
          type="button"
          className={`dm-checkbox ${task.completed ? 'checked' : ''}`}
          onClick={() => onToggle(task.id)}
          aria-label={task.completed ? `Mark "${task.title}" pending` : `Mark "${task.title}" completed`}
          aria-pressed={task.completed}
        >
          {task.completed && <Check size={13} strokeWidth={2.6} />}
        </button>

        <div className="task-row-body">
          <div className="task-row-title-line">
            <span className={`task-row-title ${task.completed ? 'done' : ''}`}>{task.title}</span>
            <span className={`dm-pill ${priorityInfo.className}`}>{priorityInfo.label}</span>
            {focusStats && focusStats.sessionCount > 0 && (
              <span className="dm-pill dm-pill-forest">
                {focusStats.sessionCount} pom · {formatDurationMinutes(focusStats.totalMinutes)}
              </span>
            )}
            {blockCount > 0 && (
              <span className="dm-pill dm-pill-sky">
                {blockCount} {blockCount === 1 ? 'block' : 'blocks'}
              </span>
            )}
          </div>

          {task.description && <p className="task-row-desc">{task.description}</p>}

          {showDueDate && (
            <div className="task-row-meta">
              <Calendar size={12} />
              <span>{dueDateLabel}</span>
            </div>
          )}
        </div>
      </div>

      <div className="task-row-actions">
        {onScheduleBlock && (
          <button
            type="button"
            className="dm-icon-btn"
            onClick={() => onScheduleBlock(task)}
            aria-label={`Schedule time block for ${task.title}`}
            title="Schedule time block"
          >
            <CalendarPlus size={15} />
          </button>
        )}
        {onStartFocus && (
          <button
            type="button"
            className="dm-icon-btn"
            onClick={() => onStartFocus(task)}
            aria-label={`Focus on ${task.title}`}
            title="Start Pomodoro focus"
          >
            <Timer size={15} />
          </button>
        )}
        <button
          type="button"
          className="dm-icon-btn"
          onClick={() => setEditing(true)}
          aria-label={`Edit task ${task.title}`}
          title="Edit task"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="dm-icon-btn danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete task ${task.title}`}
          title="Delete task"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}
