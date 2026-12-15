import React, { useMemo, useState } from 'react';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { sortTasks, useTasks } from '../hooks/useTasks';
import { useDaymark } from '../context/DaymarkContext';
import { formatDisplayDate, shiftDateKey } from '../utils/dateUtils';
import { getTaskFocusStats } from '../utils/pomodoroUtils';
import { getBlocksForDate, minutesToTimeString, timeStringToMinutes } from '../utils/timeBlockUtils';
import { TaskForm } from '../components/tasks/TaskForm';
import { TaskItem } from '../components/tasks/TaskItem';
import { TimeBlockModal } from '../components/planner/TimeBlockModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import '../components/tasks/Tasks.css';

export function Tasks({ onNavigate }) {
  const { tasks, todayKey, addTask, updateTask, toggleTaskCompletion, deleteTask } = useTasks();
  const {
    timeBlocks,
    allBlockCategories,
    pomodoroSessions,
    pomodoroTimerState,
    addTimeBlock,
    addCustomBlockCategory,
    launchFocusSession,
  } = useDaymark();

  const [dateScope, setDateScope] = useState('date'); // 'date' | 'all'
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [showAddForm, setShowAddForm] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [scheduleDraft, setScheduleDraft] = useState(null);
  const [pendingFocusTask, setPendingFocusTask] = useState(null);

  const visibleTasks = useMemo(() => {
    const byDate = dateScope === 'all' ? tasks : tasks.filter((t) => t.dueDate === selectedDate);
    const byStatus = byDate.filter((t) => {
      if (statusFilter === 'pending') return !t.completed;
      if (statusFilter === 'completed') return t.completed;
      return true;
    });
    return sortTasks(byStatus);
  }, [tasks, dateScope, selectedDate, statusFilter]);

  const countsForScope = useMemo(() => {
    const byDate = dateScope === 'all' ? tasks : tasks.filter((t) => t.dueDate === selectedDate);
    const completed = byDate.filter((t) => t.completed).length;
    return {
      total: byDate.length,
      completed,
      pending: byDate.length - completed,
    };
  }, [tasks, dateScope, selectedDate]);

  const blockCountByTask = useMemo(() => {
    const map = new Map();
    for (const b of timeBlocks) {
      if (b.linkedTaskId) {
        map.set(b.linkedTaskId, (map.get(b.linkedTaskId) || 0) + 1);
      }
    }
    return map;
  }, [timeBlocks]);

  const handleScheduleTask = (task) => {
    // Suggest next open hour slot on task's dueDate (starting from 09:00)
    const dayBlocks = getBlocksForDate(timeBlocks, task.dueDate);
    let suggestedStart = 9 * 60;
    for (const b of dayBlocks) {
      const bStart = timeStringToMinutes(b.startTime);
      const bEnd = timeStringToMinutes(b.endTime);
      if (suggestedStart < bEnd && suggestedStart + 60 > bStart) {
        suggestedStart = bEnd;
      }
    }
    if (suggestedStart + 60 > 23 * 60) {
      suggestedStart = 9 * 60;
    }

    setScheduleDraft({
      title: task.title,
      description: task.description || '',
      date: task.dueDate,
      startTime: minutesToTimeString(suggestedStart),
      endTime: minutesToTimeString(Math.min(23 * 60 + 55, suggestedStart + 60)),
      category: 'Work',
      colorKey: 'peach',
      linkedTaskId: task.id,
    });
  };

  const handleFocusTask = (task) => {
    if (pomodoroTimerState.status === 'running' && pomodoroTimerState.linkedTaskId !== task.id) {
      setPendingFocusTask(task);
      return;
    }
    launchFocusSession({ taskId: task.id, autoStart: true });
    onNavigate?.('focus');
  };

  const dateHeadingLabel =
    dateScope === 'all'
      ? 'All Scheduled Tasks'
      : selectedDate === todayKey
      ? `Today — ${formatDisplayDate(selectedDate, 'MMMM d, yyyy')}`
      : formatDisplayDate(selectedDate, 'EEEE, MMMM d, yyyy');

  return (
    <div className="tasks-page fade-in">
      <header className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">
            Organize intentions by date, schedule them into your planner, or launch a focused session.
          </p>
        </div>

        <button
          type="button"
          className="dm-btn dm-btn-primary"
          onClick={() => setShowAddForm((prev) => !prev)}
        >
          <Plus size={16} />
          <span>{showAddForm ? 'Close Form' : 'Quick Add Task'}</span>
        </button>
      </header>

      {showAddForm && (
        <section className="dm-card task-create-card fade-in" aria-label="Add new task">
          <TaskForm
            defaultDate={dateScope === 'date' ? selectedDate : todayKey}
            onSubmit={(payload) => {
              addTask(payload);
              if (dateScope === 'date' && payload.dueDate !== selectedDate) {
                setSelectedDate(payload.dueDate);
              }
              setShowAddForm(false);
            }}
            onCancel={() => setShowAddForm(false)}
          />
        </section>
      )}

      <div className="dm-card task-toolbar">
        <div className="task-date-controls">
          <button
            type="button"
            className={`task-date-mode-btn ${
              dateScope === 'date' && selectedDate === todayKey ? 'active' : ''
            }`}
            onClick={() => {
              setDateScope('date');
              setSelectedDate(todayKey);
            }}
          >
            Today
          </button>

          <button
            type="button"
            className={`task-date-mode-btn ${dateScope === 'all' ? 'active' : ''}`}
            onClick={() => setDateScope('all')}
          >
            All Dates
          </button>

          <div className="task-date-nav-group">
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => {
                setDateScope('date');
                setSelectedDate((d) => shiftDateKey(d, -1));
              }}
              aria-label="Previous date"
              title="Previous day"
            >
              <ChevronLeft size={16} />
            </button>

            <input
              type="date"
              className="task-date-picker"
              aria-label="Select date for tasks"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  setDateScope('date');
                  setSelectedDate(e.target.value);
                }
              }}
            />

            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => {
                setDateScope('date');
                setSelectedDate((d) => shiftDateKey(d, 1));
              }}
              aria-label="Next date"
              title="Next day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="task-status-filters" role="tablist" aria-label="Filter tasks by status">
          {[
            { id: 'all', label: `All (${countsForScope.total})` },
            { id: 'pending', label: `Pending (${countsForScope.pending})` },
            { id: 'completed', label: `Completed (${countsForScope.completed})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`filter-tab ${statusFilter === tab.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="tasks-day-heading">
        <h2 className="tasks-day-title">{dateHeadingLabel}</h2>
        <span className="tasks-day-count">
          {countsForScope.completed} of {countsForScope.total} completed
        </span>
      </div>

      {visibleTasks.length === 0 ? (
        <div className="dm-empty-state">
          <h3 className="dm-empty-state-title">
            {statusFilter === 'completed'
              ? 'No completed tasks here yet'
              : statusFilter === 'pending' && countsForScope.total > 0
              ? 'Everything on this list is complete'
              : 'No tasks for this view'}
          </h3>
          <p className="dm-empty-state-text">
            {dateScope === 'all'
              ? 'Add a task to start organizing your upcoming days.'
              : `Nothing assigned to ${
                  selectedDate === todayKey ? 'today' : formatDisplayDate(selectedDate, 'MMMM d')
                } under this filter.`}
          </p>
          {!showAddForm && (
            <button type="button" className="dm-btn dm-btn-secondary" onClick={() => setShowAddForm(true)}>
              <Plus size={15} />
              <span>Add Task</span>
            </button>
          )}
        </div>
      ) : (
        <div className="tasks-list">
          {visibleTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={toggleTaskCompletion}
              onUpdate={updateTask}
              onDelete={(t) => setTaskToDelete(t)}
              showDueDate={dateScope === 'all' || task.dueDate !== todayKey}
              focusStats={getTaskFocusStats(task.id, pomodoroSessions)}
              blockCount={blockCountByTask.get(task.id) || 0}
              onScheduleBlock={handleScheduleTask}
              onStartFocus={handleFocusTask}
            />
          ))}
        </div>
      )}

      <TimeBlockModal
        open={Boolean(scheduleDraft)}
        initialValues={scheduleDraft}
        allCategories={allBlockCategories}
        tasks={tasks}
        onAddCustomCategory={addCustomBlockCategory}
        onSave={(payload) => addTimeBlock(payload)}
        onClose={() => setScheduleDraft(null)}
      />

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete task?"
        message={
          taskToDelete
            ? `Are you sure you want to delete "${taskToDelete.title}"? Historical focus records for this task will be preserved.`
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

      <ConfirmDialog
        open={Boolean(pendingFocusTask)}
        title="Switch active focus timer?"
        message={
          pendingFocusTask
            ? `A focus timer is currently running. Switching to "${pendingFocusTask.title}" will start a new focus session for this task without recording the interrupted run.`
            : ''
        }
        confirmLabel="Switch & Start"
        tone="primary"
        onConfirm={() => {
          if (pendingFocusTask) {
            launchFocusSession({ taskId: pendingFocusTask.id, autoStart: true });
            setPendingFocusTask(null);
            onNavigate?.('focus');
          }
        }}
        onCancel={() => setPendingFocusTask(null)}
      />
    </div>
  );
}
