import React, { useState } from 'react';
import { WEEKDAY_OPTIONS } from '../../utils/dateUtils';
import './Habits.css';

const SUGGESTED_CATEGORIES = ['Wellness', 'Mind', 'Body', 'Focus', 'Home', 'Creative'];

export function HabitForm({ initialHabit = null, onSubmit, onCancel, submitLabel }) {
  const [name, setName] = useState(initialHabit?.name || '');
  const [category, setCategory] = useState(initialHabit?.category || '');
  const [scheduleType, setScheduleType] = useState(initialHabit?.scheduleType || 'everyday');
  const [customDays, setCustomDays] = useState(
    initialHabit?.scheduleType === 'custom' && Array.isArray(initialHabit.daysOfWeek)
      ? initialHabit.daysOfWeek
      : [1, 3, 5]
  );
  const [error, setError] = useState('');

  const toggleDay = (dayIdx) => {
    setError('');
    setCustomDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a habit name.');
      return;
    }
    if (scheduleType === 'custom' && customDays.length === 0) {
      setError('Please select at least one day for a custom schedule.');
      return;
    }
    onSubmit({
      name: name.trim(),
      category: category.trim(),
      scheduleType,
      customDays,
    });
  };

  return (
    <form className="habit-form" onSubmit={handleSubmit} noValidate>
      <div className="habit-form-grid">
        <div>
          <label className="dm-label" htmlFor="habit-name-input">
            Habit name *
          </label>
          <input
            id="habit-name-input"
            type="text"
            className="dm-input"
            placeholder="e.g., Morning stillness, Read 20 pages, Evening walk"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            autoFocus
            maxLength={80}
          />
        </div>

        <div>
          <label className="dm-label" htmlFor="habit-category-input">
            Category <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
          </label>
          <input
            id="habit-category-input"
            type="text"
            className="dm-input"
            placeholder="e.g., Wellness, Focus"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={30}
          />
          <div className="category-chips" aria-label="Suggested categories">
            {SUGGESTED_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`category-chip ${category === cat ? 'selected' : ''}`}
                onClick={() => setCategory(category === cat ? '' : cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="habit-schedule-section">
        <span className="dm-label">Repeat schedule</span>
        <div className="schedule-type-pills" role="radiogroup" aria-label="Repeat schedule">
          {[
            { id: 'everyday', label: 'Every day' },
            { id: 'weekdays', label: 'Weekdays' },
            { id: 'weekends', label: 'Weekends' },
            { id: 'custom', label: 'Custom days' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={scheduleType === opt.id}
              className={`schedule-pill ${scheduleType === opt.id ? 'active' : ''}`}
              onClick={() => {
                setScheduleType(opt.id);
                setError('');
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {scheduleType === 'custom' && (
          <div className="weekday-picker" role="group" aria-label="Select days of the week">
            {WEEKDAY_OPTIONS.map((day) => {
              const selected = customDays.includes(day.index);
              return (
                <button
                  key={day.index}
                  type="button"
                  aria-pressed={selected}
                  className={`weekday-btn ${selected ? 'selected' : ''}`}
                  onClick={() => toggleDay(day.index)}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <p className="form-error-msg" role="alert">
          {error}
        </p>
      )}

      <div className="habit-form-actions">
        {onCancel && (
          <button type="button" className="dm-btn dm-btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="dm-btn dm-btn-primary">
          {submitLabel || (initialHabit ? 'Save Changes' : 'Create Habit')}
        </button>
      </div>
    </form>
  );
}
