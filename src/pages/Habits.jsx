import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Check, CalendarClock, ShieldCheck } from 'lucide-react';
import { useHabits } from '../hooks/useHabits';
import { formatScheduleLabel, isHabitScheduledForDate } from '../utils/calculations';
import { getTodayKey } from '../utils/dateUtils';
import { HabitForm } from '../components/habits/HabitForm';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import '../components/habits/Habits.css';

export function Habits() {
  const {
    activeHabits,
    todayCompletedIds,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
  } = useHabits();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [habitToDelete, setHabitToDelete] = useState(null);

  const todayKey = getTodayKey();

  const handleCreate = (payload) => {
    addHabit(payload);
    setShowCreateForm(false);
  };

  const handleUpdate = (habitId, payload) => {
    updateHabit(habitId, payload);
    setEditingHabitId(null);
  };

  const handleConfirmDelete = () => {
    if (habitToDelete) {
      deleteHabit(habitToDelete.id);
      setHabitToDelete(null);
    }
  };

  return (
    <div className="habits-page fade-in">
      <header className="page-header">
        <div>
          <h1 className="page-title">My Habits</h1>
          <p className="page-subtitle">
            Build quiet, repeatable rituals. Schedule changes apply going forward and never rewrite past records.
          </p>
        </div>
        {!showCreateForm && (
          <button
            type="button"
            className="dm-btn dm-btn-primary"
            onClick={() => {
              setEditingHabitId(null);
              setShowCreateForm(true);
            }}
          >
            <Plus size={16} />
            <span>New Habit</span>
          </button>
        )}
      </header>

      {showCreateForm && (
        <section className="dm-card habit-editor-card fade-in" aria-label="Create new habit">
          <div className="habit-editor-header">
            <h2 className="habit-editor-title">Create a New Habit</h2>
          </div>
          <HabitForm onSubmit={handleCreate} onCancel={() => setShowCreateForm(false)} />
        </section>
      )}

      {activeHabits.length === 0 ? (
        <div className="dm-empty-state" style={{ marginTop: 12 }}>
          <h2 className="dm-empty-state-title">No habits yet</h2>
          <p className="dm-empty-state-text">
            Start with one or two gentle daily anchors — a morning glass of water, ten minutes of reading, or an
            evening walk.
          </p>
          {!showCreateForm && (
            <button type="button" className="dm-btn dm-btn-primary" onClick={() => setShowCreateForm(true)}>
              <Plus size={16} />
              <span>Add Your First Habit</span>
            </button>
          )}
        </div>
      ) : (
        <div className="habits-list">
          {activeHabits.map((habit) => {
            const isEditing = editingHabitId === habit.id;
            const scheduledToday = isHabitScheduledForDate(habit, todayKey);
            const completedToday = scheduledToday && todayCompletedIds.has(habit.id);

            if (isEditing) {
              return (
                <div key={habit.id} className="dm-card habit-editor-card fade-in">
                  <div className="habit-editor-header">
                    <h2 className="habit-editor-title">Edit Habit</h2>
                  </div>
                  <HabitForm
                    initialHabit={habit}
                    onSubmit={(payload) => handleUpdate(habit.id, payload)}
                    onCancel={() => setEditingHabitId(null)}
                  />
                </div>
              );
            }

            return (
              <article
                key={habit.id}
                className={`dm-card dm-card-interactive habit-row-card ${completedToday ? 'completed' : ''}`}
              >
                <div className="habit-row-left">
                  {scheduledToday ? (
                    <button
                      type="button"
                      className={`dm-checkbox ${completedToday ? 'checked' : ''}`}
                      onClick={() => toggleHabitCompletion(habit.id, todayKey)}
                      aria-label={
                        completedToday
                          ? `Mark "${habit.name}" incomplete for today`
                          : `Mark "${habit.name}" complete for today`
                      }
                      aria-pressed={completedToday}
                    >
                      {completedToday && <Check size={13} strokeWidth={2.6} />}
                    </button>
                  ) : (
                    <span
                      className="habit-rest-dot"
                      title="Not scheduled for today"
                      aria-label="Not scheduled for today"
                    />
                  )}

                  <div className="habit-row-info">
                    <div className="habit-row-title-line">
                      <span className={`habit-row-name ${completedToday ? 'done' : ''}`}>{habit.name}</span>
                      {habit.category && <span className="dm-pill dm-pill-lavender">{habit.category}</span>}
                      {scheduledToday ? (
                        <span className={`dm-pill ${completedToday ? 'dm-pill-forest' : 'dm-pill-neutral'}`}>
                          {completedToday ? 'Done today' : 'Due today'}
                        </span>
                      ) : (
                        <span className="dm-pill dm-pill-neutral" style={{ opacity: 0.72 }}>
                          Rest day
                        </span>
                      )}
                    </div>
                    <div className="habit-row-meta">
                      <CalendarClock size={13} />
                      <span>{formatScheduleLabel(habit)}</span>
                    </div>
                  </div>
                </div>

                <div className="habit-row-actions">
                  <button
                    type="button"
                    className="dm-icon-btn"
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingHabitId(habit.id);
                    }}
                    aria-label={`Edit ${habit.name}`}
                    title="Edit habit"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="dm-icon-btn danger"
                    onClick={() => setHabitToDelete(habit)}
                    aria-label={`Delete ${habit.name}`}
                    title="Delete habit"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="habits-footnote">
        <ShieldCheck size={14} />
        <span>
          Past completion history is snapshotted daily — editing or removing a habit keeps earlier statistics intact.
        </span>
      </div>

      <ConfirmDialog
        open={Boolean(habitToDelete)}
        title="Remove habit?"
        message={
          habitToDelete
            ? `"${habitToDelete.name}" will no longer appear in today's or future checklists. Historical completion records from previous days will be preserved in your statistics.`
            : ''
        }
        confirmLabel="Remove Habit"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setHabitToDelete(null)}
      />
    </div>
  );
}
