import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, AlertCircle } from 'lucide-react';
import { sortTasks } from '../../hooks/useTasks';
import { minutesToTimeString, timeStringToMinutes } from '../../utils/timeBlockUtils';
import '../common/Common.css';
import './Planner.css';

const COLOR_OPTIONS = [
  { key: 'lavender', label: 'Lavender', bg: '#E8DDF4' },
  { key: 'sage', label: 'Sage', bg: '#DDEBDD' },
  { key: 'cherry', label: 'Cherry', bg: '#F2DDE2' },
  { key: 'peach', label: 'Peach', bg: '#FAECE2' },
  { key: 'butter', label: 'Butter', bg: '#FBF4D8' },
  { key: 'sky', label: 'Sky', bg: '#E5F1F8' },
];

export function TimeBlockModal({
  open,
  initialValues = null,
  editingBlock = null,
  allCategories = [],
  tasks = [],
  onSave,
  onAddCustomCategory,
  onEditConflictingBlock,
  onClose,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState('Study');
  const [colorKey, setColorKey] = useState('lavender');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [errorInfo, setErrorInfo] = useState(null);

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks]);

  useEffect(() => {
    if (!open) return;
    const src = editingBlock || initialValues || {};
    setTitle(src.title || '');
    setDescription(src.description || '');
    setDate(src.date || '');
    setStartTime(src.startTime || '09:00');
    setEndTime(src.endTime || '10:00');
    const cat = src.category || 'Study';
    setCategory(cat);
    const matched = allCategories.find((c) => c.label === cat);
    setColorKey(src.colorKey || matched?.colorKey || 'lavender');
    setLinkedTaskId(src.linkedTaskId || '');
    setErrorInfo(null);
    setShowNewCategory(false);
    setNewCategoryName('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingBlock, initialValues]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    const matched = allCategories.find((c) => c.label === nextCat);
    if (matched) setColorKey(matched.colorKey);
  };

  const handleTaskSelect = (nextTaskId) => {
    setLinkedTaskId(nextTaskId);
    if (nextTaskId && !title.trim()) {
      const task = tasks.find((t) => t.id === nextTaskId);
      if (task) setTitle(task.title);
    }
  };

  const handleQuickDuration = (minutes) => {
    const startMin = timeStringToMinutes(startTime);
    const nextEndMin = Math.min(23 * 60 + 55, startMin + minutes);
    setEndTime(minutesToTimeString(nextEndMin));
    setErrorInfo(null);
  };

  const handleCreateCustomCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = onAddCustomCategory?.({ label: trimmed, colorKey });
    if (created) {
      setCategory(created.label);
      setNewCategoryName('');
      setShowNewCategory(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = onSave({
      title: title.trim(),
      description: description.trim(),
      date,
      startTime,
      endTime,
      category,
      colorKey,
      linkedTaskId: linkedTaskId || null,
    });
    if (res && !res.valid) {
      setErrorInfo(res);
      return;
    }
    onClose();
  };

  return (
    <div className="dm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="block-modal-title">
      <div className="dm-modal dm-card block-modal fade-in">
        <div className="dm-modal-header">
          <h3 id="block-modal-title" className="dm-modal-title">
            {editingBlock ? 'Edit Time Block' : 'Schedule Time Block'}
          </h3>
          <button type="button" className="dm-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form className="block-form" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="dm-label" htmlFor="block-title-input">
              Activity title *
            </label>
            <input
              id="block-title-input"
              type="text"
              className="dm-input"
              placeholder="e.g., Deep study session, Build API integration, Evening reading"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorInfo) setErrorInfo(null);
              }}
              autoFocus
              maxLength={100}
            />
          </div>

          <div className="block-time-row">
            <div>
              <label className="dm-label" htmlFor="block-date-input">
                Date
              </label>
              <input
                id="block-date-input"
                type="date"
                className="dm-input"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrorInfo(null);
                }}
              />
            </div>

            <div>
              <label className="dm-label" htmlFor="block-start-input">
                Start time
              </label>
              <input
                id="block-start-input"
                type="time"
                className="dm-input"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setErrorInfo(null);
                }}
              />
            </div>

            <div>
              <label className="dm-label" htmlFor="block-end-input">
                End time
              </label>
              <input
                id="block-end-input"
                type="time"
                className="dm-input"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setErrorInfo(null);
                }}
              />
            </div>
          </div>

          <div className="duration-quick-chips" aria-label="Quick duration presets">
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Duration:</span>
            {[
              { label: '30m', mins: 30 },
              { label: '45m', mins: 45 },
              { label: '1h', mins: 60 },
              { label: '1.5h', mins: 90 },
              { label: '2h', mins: 120 },
            ].map((d) => (
              <button
                key={d.mins}
                type="button"
                className="duration-chip"
                onClick={() => handleQuickDuration(d.mins)}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="dm-label" htmlFor="block-category-select">
                Category
              </label>
              <button
                type="button"
                className="dm-btn dm-btn-ghost dm-btn-sm"
                style={{ padding: '2px 8px', marginBottom: 4 }}
                onClick={() => setShowNewCategory((v) => !v)}
              >
                <Plus size={12} />
                <span>{showNewCategory ? 'Cancel' : 'Custom Category'}</span>
              </button>
            </div>
            <select
              id="block-category-select"
              className="dm-select"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              {allCategories.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label}
                </option>
              ))}
            </select>

            {showNewCategory && (
              <div className="custom-cat-inline">
                <input
                  type="text"
                  className="dm-input"
                  placeholder="New category name..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  maxLength={32}
                />
                <button
                  type="button"
                  className="dm-btn dm-btn-secondary dm-btn-sm"
                  onClick={handleCreateCustomCategory}
                >
                  Add
                </button>
              </div>
            )}
          </div>

          <div>
            <span className="dm-label">Card colour</span>
            <div className="color-swatch-row">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`color-swatch-btn ${colorKey === c.key ? 'selected' : ''}`}
                  style={{ background: c.bg }}
                  onClick={() => setColorKey(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="dm-label" htmlFor="block-task-select">
              Link an existing task <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <select
              id="block-task-select"
              className="dm-select"
              value={linkedTaskId}
              onChange={(e) => handleTaskSelect(e.target.value)}
            >
              <option value="">No linked task</option>
              {sortedTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.completed ? '✓ ' : ''}
                  {t.title} ({t.dueDate})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="dm-label" htmlFor="block-desc-input">
              Notes <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <textarea
              id="block-desc-input"
              className="dm-textarea"
              rows={2}
              placeholder="Outline goals or reminders for this block..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
            />
          </div>

          {errorInfo && (
            <div className="conflict-banner" role="alert">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                <AlertCircle size={15} />
                <span>{errorInfo.message}</span>
              </div>
              {errorInfo.conflictingBlock && onEditConflictingBlock && (
                <div>
                  <button
                    type="button"
                    className="dm-btn dm-btn-secondary dm-btn-sm"
                    onClick={() => onEditConflictingBlock(errorInfo.conflictingBlock)}
                  >
                    Edit &ldquo;{errorInfo.conflictingBlock.title}&rdquo; instead
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="dm-modal-actions" style={{ marginTop: 4 }}>
            <button type="button" className="dm-btn dm-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="dm-btn dm-btn-primary">
              {editingBlock ? 'Save Changes' : 'Save Time Block'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
