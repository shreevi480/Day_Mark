import React, { useState } from 'react';
import { getTodayKey } from '../../utils/dateUtils';
import './Tasks.css';

const PRIORITIES = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
];

export function TaskForm({
  initialTask = null,
  defaultDate = getTodayKey(),
  onSubmit,
  onCancel,
  compact = false,
}) {
  const [title, setTitle] = useState(initialTask?.title || '');
  const [description, setDescription] = useState(initialTask?.description || '');
  const [dueDate, setDueDate] = useState(initialTask?.dueDate || defaultDate || getTodayKey());
  const [priority, setPriority] = useState(initialTask?.priority || 'medium');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || getTodayKey(),
      priority,
    });
    if (!initialTask) {
      setTitle('');
      setDescription('');
    }
  };

  return (
    <form className={`task-form ${compact ? 'compact' : ''}`} onSubmit={handleSubmit} noValidate>
      <div className="task-form-main">
        <div>
          <label className="dm-label" htmlFor="task-title-input">
            Task title *
          </label>
          <input
            id="task-title-input"
            type="text"
            className="dm-input"
            placeholder="What would you like to accomplish?"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            autoFocus
            maxLength={120}
          />
        </div>

        {!compact && (
          <div>
            <label className="dm-label" htmlFor="task-desc-input">
              Notes <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <textarea
              id="task-desc-input"
              className="dm-textarea"
              rows={2}
              placeholder="Add any quiet details or context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
            />
          </div>
        )}
      </div>

      <div className="task-form-meta-row">
        <div className="task-date-field">
          <label className="dm-label" htmlFor="task-date-input">
            Due date
          </label>
          <input
            id="task-date-input"
            type="date"
            className="dm-input"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <div className="task-priority-field">
          <span className="dm-label">Priority</span>
          <div className="priority-pills" role="radiogroup" aria-label="Task priority">
            {PRIORITIES.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={priority === p.id}
                className={`priority-pill priority-${p.id} ${priority === p.id ? 'active' : ''}`}
                onClick={() => setPriority(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p className="form-error-msg" role="alert">
          {error}
        </p>
      )}

      <div className="task-form-actions">
        {onCancel && (
          <button type="button" className="dm-btn dm-btn-secondary dm-btn-sm" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="dm-btn dm-btn-primary dm-btn-sm">
          {initialTask ? 'Save Task' : 'Add Task'}
        </button>
      </div>
    </form>
  );
}
