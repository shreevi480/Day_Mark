import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  SkipForward,
  Timer,
  CheckSquare,
} from 'lucide-react';
import { useTimeBlocks } from '../hooks/useTimeBlocks';
import { useDaymark } from '../context/DaymarkContext';
import { formatDisplayDate, shiftDateKey } from '../utils/dateUtils';
import {
  formatDurationMinutes,
  formatTime12h,
  getBlockDurationMinutes,
  getCurrentMinutesOfDay,
  isBlockCurrentlyActive,
  minutesToTimeString,
  TIMELINE_END_HOUR,
  TIMELINE_START_HOUR,
  timeStringToMinutes,
} from '../utils/timeBlockUtils';
import { getTimeBlockFocusStats } from '../utils/pomodoroUtils';
import { TimeBlockModal } from '../components/planner/TimeBlockModal';
import { TimeBlockDetailModal } from '../components/planner/TimeBlockDetailModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import '../components/planner/Planner.css';

const PX_PER_MINUTE = 1.1; // 66px per hour -> spacious & crisp 6 AM - 11 PM timeline

export function Planner({ onNavigate }) {
  const { pomodoroTimerState, todayKey: contextTodayKey } = useDaymark();
  const [selectedDate, setSelectedDate] = useState(contextTodayKey);
  const {
    dayBlocks,
    summary,
    allBlockCategories,
    tasks,
    pomodoroSessions,
    todayKey,
    addTimeBlock,
    updateTimeBlock,
    setTimeBlockStatus,
    deleteTimeBlock,
    addCustomBlockCategory,
    launchFocusSession,
  } = useTimeBlocks(selectedDate);

  const [now, setNow] = useState(() => new Date());
  const [createOpen, setCreateOpen] = useState(false);
  const [createInitial, setCreateInitial] = useState(null);
  const [editingBlock, setEditingBlock] = useState(null);
  const [activeDetailBlockId, setActiveDetailBlockId] = useState(null);
  const [blockToDelete, setBlockToDelete] = useState(null);
  const [pendingFocusSwitchBlock, setPendingFocusSwitchBlock] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const activeDetailBlock = useMemo(
    () => dayBlocks.find((b) => b.id === activeDetailBlockId) || null,
    [dayBlocks, activeDetailBlockId]
  );

  // Default 6 AM (06:00) to 11 PM (23:00), gracefully expanding if a block falls outside
  const { startHour, endHour } = useMemo(() => {
    let minH = TIMELINE_START_HOUR;
    let maxH = TIMELINE_END_HOUR;
    for (const b of dayBlocks) {
      const sH = Math.floor(timeStringToMinutes(b.startTime) / 60);
      const eH = Math.ceil(timeStringToMinutes(b.endTime) / 60);
      if (sH < minH) minH = sH;
      if (eH > maxH) maxH = Math.min(24, eH);
    }
    return { startHour: minH, endHour: maxH };
  }, [dayBlocks]);

  const timelineStartMin = startHour * 60;
  const timelineEndMin = endHour * 60;
  const totalHeight = (timelineEndMin - timelineStartMin) * PX_PER_MINUTE;
  const hourHeight = 60 * PX_PER_MINUTE;

  const hours = useMemo(
    () => Array.from({ length: endHour - startHour }, (_, i) => startHour + i),
    [startHour, endHour]
  );

  const isViewingToday = selectedDate === todayKey;
  const currentMin = getCurrentMinutesOfDay(now);
  const showNowLine =
    isViewingToday && currentMin >= timelineStartMin && currentMin <= timelineEndMin;
  const nowTopPx = (currentMin - timelineStartMin) * PX_PER_MINUTE;

  const openCreateAtTime = (startMinutes) => {
    const endMinutes = Math.min(23 * 60 + 55, startMinutes + 60);
    setEditingBlock(null);
    setCreateInitial({
      date: selectedDate,
      startTime: minutesToTimeString(startMinutes),
      endTime: minutesToTimeString(endMinutes),
      category: 'Study',
      colorKey: 'lavender',
    });
    setCreateOpen(true);
  };

  const handleDuplicate = (block) => {
    setActiveDetailBlockId(null);
    setEditingBlock(null);
    const dur = Math.max(30, getBlockDurationMinutes(block));
    const endMin = timeStringToMinutes(block.endTime);
    const nextStart = endMin + dur <= 23 * 60 + 55 ? endMin : timeStringToMinutes(block.startTime);
    const nextEnd = Math.min(23 * 60 + 55, nextStart + dur);

    setCreateInitial({
      title: `${block.title} (Copy)`,
      description: block.description,
      date: block.date,
      startTime: minutesToTimeString(nextStart),
      endTime: minutesToTimeString(nextEnd),
      category: block.category,
      colorKey: block.colorKey,
      linkedTaskId: block.linkedTaskId || '',
    });
    setCreateOpen(true);
  };

  const handleStartFocusFromBlock = (block) => {
    if (pomodoroTimerState.status === 'running' && pomodoroTimerState.linkedTimeBlockId !== block.id) {
      setPendingFocusSwitchBlock(block);
      return;
    }
    launchFocusSession({
      taskId: block.linkedTaskId || null,
      timeBlockId: block.id,
      timeBlockTitle: block.title,
      autoStart: true,
    });
    setActiveDetailBlockId(null);
    onNavigate('focus');
  };

  return (
    <div className="planner-page fade-in">
      <header className="page-header">
        <div>
          <h1 className="page-title">Daily Planner</h1>
          <p className="page-subtitle">
            Give your priorities real breathing room on the clock — one block at a time.
          </p>
        </div>

        <div className="planner-header-controls">
          <button
            type="button"
            className="dm-btn dm-btn-primary"
            onClick={() => openCreateAtTime(9 * 60)}
          >
            <Plus size={16} />
            <span>Add Time Block</span>
          </button>
        </div>
      </header>

      {/* Daily Schedule Summary */}
      <section className="planner-summary-grid" aria-label="Daily schedule summary">
        <div className="dm-card planner-summary-card">
          <span className="planner-summary-label">Planned Time</span>
          <span className="planner-summary-value">
            {formatDurationMinutes(summary.totalPlannedMinutes)}
          </span>
        </div>
        <div className="dm-card planner-summary-card">
          <span className="planner-summary-label">Completed Time</span>
          <span className="planner-summary-value" style={{ color: 'var(--sage-ink)' }}>
            {formatDurationMinutes(summary.totalCompletedMinutes)}
          </span>
        </div>
        <div className="dm-card planner-summary-card">
          <span className="planner-summary-label">Remaining Time</span>
          <span className="planner-summary-value" style={{ color: 'var(--peach-ink)' }}>
            {formatDurationMinutes(summary.remainingPlannedMinutes)}
          </span>
        </div>
        <div className="dm-card planner-summary-card">
          <span className="planner-summary-label">Scheduled Blocks</span>
          <span className="planner-summary-value">{summary.scheduledCount}</span>
        </div>
        <div className="dm-card planner-summary-card">
          <span className="planner-summary-label">Completed Blocks</span>
          <span className="planner-summary-value" style={{ color: 'var(--butter-ink)' }}>
            {summary.completedCount}
          </span>
        </div>
      </section>

      {/* Date Navigation Toolbar */}
      <div className="dm-card planner-toolbar">
        <div className="planner-date-heading">
          <h2 className="planner-date-title">
            {formatDisplayDate(selectedDate, 'EEEE, MMMM d, yyyy')}
          </h2>
          {isViewingToday && <span className="dm-pill dm-pill-forest">Today</span>}
        </div>

        <div className="task-date-controls">
          <button
            type="button"
            className={`task-date-mode-btn ${isViewingToday ? 'active' : ''}`}
            onClick={() => setSelectedDate(todayKey)}
          >
            Today
          </button>

          <div className="task-date-nav-group">
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
              aria-label="Previous day"
              title="Previous day"
            >
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              className="task-date-picker"
              aria-label="Choose planner date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
            />
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
              aria-label="Next day"
              title="Next day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Vertical Hourly Timeline */}
      <section className="dm-card planner-timeline-card" aria-label="Daily timeline">
        <p className="planner-timeline-hint">
          Click any half-hour slot to schedule a block, or click an existing block to manage or start focus.
        </p>

        <div className="timeline-scroll-area">
          <div className="timeline-grid" style={{ height: totalHeight }}>
            {/* Hour Labels */}
            <div className="timeline-hours-col">
              {hours.map((hr, idx) => (
                <div
                  key={hr}
                  className="timeline-hour-label"
                  style={{ top: idx * hourHeight }}
                >
                  {formatTime12h(`${String(hr).padStart(2, '0')}:00`).replace(':00 ', ' ')}
                </div>
              ))}
              <div
                className="timeline-hour-label"
                style={{ top: hours.length * hourHeight }}
              >
                {endHour === 24
                  ? '12 AM'
                  : formatTime12h(`${String(endHour).padStart(2, '0')}:00`).replace(':00 ', ' ')}
              </div>
            </div>

            {/* Schedule Track */}
            <div className="timeline-track">
              {hours.map((hr) => (
                <div
                  key={hr}
                  className="timeline-hour-slot"
                  style={{ height: hourHeight }}
                >
                  <div
                    className="timeline-half-slot top"
                    role="button"
                    tabIndex={0}
                    aria-label={`Schedule at ${formatTime12h(`${String(hr).padStart(2, '0')}:00`)}`}
                    onClick={() => openCreateAtTime(hr * 60)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openCreateAtTime(hr * 60);
                      }
                    }}
                  />
                  <div
                    className="timeline-half-slot bottom"
                    role="button"
                    tabIndex={0}
                    aria-label={`Schedule at ${formatTime12h(`${String(hr).padStart(2, '0')}:30`)}`}
                    onClick={() => openCreateAtTime(hr * 60 + 30)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openCreateAtTime(hr * 60 + 30);
                      }
                    }}
                  />
                </div>
              ))}

              {/* Current Time Indicator */}
              {showNowLine && (
                <div className="timeline-now-line" style={{ top: nowTopPx }} aria-label="Current time">
                  <span className="timeline-now-dot" />
                  <span className="timeline-now-rule" />
                </div>
              )}

              {/* Scheduled Blocks */}
              {dayBlocks.map((block) => {
                const startMin = timeStringToMinutes(block.startTime);
                const endMin = timeStringToMinutes(block.endTime);
                const durationMin = Math.max(15, endMin - startMin);
                const topPx = (startMin - timelineStartMin) * PX_PER_MINUTE + 1;
                const heightPx = Math.max(28, durationMin * PX_PER_MINUTE - 2);
                const isCompact = heightPx < 54;
                const isLive = isBlockCurrentlyActive(block, todayKey, now);
                const linkedTask = block.linkedTaskId
                  ? tasks.find((t) => t.id === block.linkedTaskId)
                  : null;
                const blockFocus = getTimeBlockFocusStats(block.id, pomodoroSessions);

                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => setActiveDetailBlockId(block.id)}
                    className={`timeline-block block-color-${block.colorKey} status-${block.status} ${
                      isCompact ? 'compact' : ''
                    } ${isLive ? 'is-live' : ''}`}
                    style={{ top: topPx, height: heightPx }}
                  >
                    <div className="timeline-block-top">
                      <div className="timeline-block-title-wrap">
                        {block.status === 'completed' && (
                          <CheckCircle2 size={14} style={{ color: 'var(--sage-ink)', flexShrink: 0 }} />
                        )}
                        {block.status === 'skipped' && (
                          <SkipForward size={13} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                        )}
                        <span className="timeline-block-title">{block.title}</span>
                      </div>

                      <div className="timeline-block-badges">
                        {blockFocus.sessionCount > 0 && (
                          <span className="dm-pill dm-pill-forest" style={{ padding: '1px 7px', fontSize: '0.69rem' }}>
                            <Timer size={10} />
                            {formatDurationMinutes(blockFocus.totalMinutes)}
                          </span>
                        )}
                        <span className="dm-pill dm-pill-neutral" style={{ padding: '1px 7px', fontSize: '0.69rem' }}>
                          {block.category}
                        </span>
                      </div>
                    </div>

                    {!isCompact && (
                      <div className="timeline-block-meta">
                        <span>
                          {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)} ·{' '}
                          {formatDurationMinutes(durationMin)}
                        </span>
                        {linkedTask && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CheckSquare size={11} />
                            <span>
                              {linkedTask.title}
                              {linkedTask.completed ? ' (Done)' : ''}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Create / Edit Modal */}
      <TimeBlockModal
        open={createOpen || Boolean(editingBlock)}
        initialValues={createInitial}
        editingBlock={editingBlock}
        allCategories={allBlockCategories}
        tasks={tasks}
        onAddCustomCategory={addCustomBlockCategory}
        onSave={(payload) => {
          if (editingBlock) {
            return updateTimeBlock(editingBlock.id, payload);
          }
          return addTimeBlock(payload);
        }}
        onEditConflictingBlock={(conflictBlock) => {
          setCreateOpen(false);
          setEditingBlock(conflictBlock);
          setSelectedDate(conflictBlock.date);
        }}
        onClose={() => {
          setCreateOpen(false);
          setEditingBlock(null);
        }}
      />

      {/* Block Detail Modal */}
      <TimeBlockDetailModal
        block={activeDetailBlock}
        tasks={tasks}
        sessions={pomodoroSessions}
        onClose={() => setActiveDetailBlockId(null)}
        onSetStatus={setTimeBlockStatus}
        onEdit={(b) => {
          setActiveDetailBlockId(null);
          setEditingBlock(b);
        }}
        onDuplicate={handleDuplicate}
        onDelete={(b) => {
          setActiveDetailBlockId(null);
          setBlockToDelete(b);
        }}
        onStartFocus={handleStartFocusFromBlock}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(blockToDelete)}
        title="Delete time block?"
        message={
          blockToDelete
            ? `Remove "${blockToDelete.title}" (${formatTime12h(blockToDelete.startTime)} – ${formatTime12h(
                blockToDelete.endTime
              )}) from your schedule? Any linked task or past focus logs will remain intact.`
            : ''
        }
        confirmLabel="Delete Block"
        tone="danger"
        onConfirm={() => {
          if (blockToDelete) {
            deleteTimeBlock(blockToDelete.id);
            setBlockToDelete(null);
          }
        }}
        onCancel={() => setBlockToDelete(null)}
      />

      {/* Confirm Switching an Already Running Timer */}
      <ConfirmDialog
        open={Boolean(pendingFocusSwitchBlock)}
        title="Switch active focus timer?"
        message={
          pendingFocusSwitchBlock
            ? `A focus timer is currently running. Switching to "${pendingFocusSwitchBlock.title}" will start a new focus session for this block without recording the interrupted run.`
            : ''
        }
        confirmLabel="Switch & Start"
        tone="primary"
        onConfirm={() => {
          if (pendingFocusSwitchBlock) {
            launchFocusSession({
              taskId: pendingFocusSwitchBlock.linkedTaskId || null,
              timeBlockId: pendingFocusSwitchBlock.id,
              timeBlockTitle: pendingFocusSwitchBlock.title,
              autoStart: true,
            });
            setPendingFocusSwitchBlock(null);
            setActiveDetailBlockId(null);
            onNavigate('focus');
          }
        }}
        onCancel={() => setPendingFocusSwitchBlock(null)}
      />
    </div>
  );
}
