import React, { useEffect } from 'react';
import {
  X,
  CheckCircle2,
  SkipForward,
  RotateCcw,
  Pencil,
  Copy,
  Trash2,
  Timer,
  CheckSquare,
  Clock,
} from 'lucide-react';
import { formatDisplayDate } from '../../utils/dateUtils';
import {
  formatDurationMinutes,
  formatTime12h,
  getBlockDurationMinutes,
} from '../../utils/timeBlockUtils';
import { getTaskFocusStats, getTimeBlockFocusStats } from '../../utils/pomodoroUtils';
import '../common/Common.css';
import './Planner.css';

export function TimeBlockDetailModal({
  block,
  tasks = [],
  sessions = [],
  onClose,
  onSetStatus,
  onEdit,
  onDuplicate,
  onDelete,
  onStartFocus,
}) {
  useEffect(() => {
    if (!block) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [block, onClose]);

  if (!block) return null;

  const duration = getBlockDurationMinutes(block);
  const linkedTask = block.linkedTaskId ? tasks.find((t) => t.id === block.linkedTaskId) : null;
  const blockFocus = getTimeBlockFocusStats(block.id, sessions);
  const taskFocus = linkedTask ? getTaskFocusStats(linkedTask.id, sessions) : null;

  const statusPillClass =
    block.status === 'completed'
      ? 'dm-pill-forest'
      : block.status === 'skipped'
      ? 'dm-pill-cherry'
      : 'dm-pill-lavender';

  const statusLabel =
    block.status === 'completed'
      ? 'Completed'
      : block.status === 'skipped'
      ? 'Skipped'
      : 'Planned';

  return (
    <div className="dm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="block-detail-title">
      <div className="dm-modal dm-card block-modal fade-in">
        <div className="dm-modal-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className={`dm-pill ${statusPillClass}`}>{statusLabel}</span>
              <span className="dm-pill dm-pill-neutral">{block.category}</span>
            </div>
            <h3 id="block-detail-title" className="dm-modal-title">
              {block.title}
            </h3>
          </div>
          <button type="button" className="dm-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="block-detail-section">
          <div className="block-detail-info-grid">
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Date</div>
              <div style={{ fontWeight: 600 }}>{formatDisplayDate(block.date, 'EEE, MMM d, yyyy')}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Time &amp; Duration</div>
              <div style={{ fontWeight: 600 }}>
                {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)} (
                {formatDurationMinutes(duration)})
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Block Focus Logged</div>
              <div style={{ fontWeight: 600 }}>
                {blockFocus.sessionCount} {blockFocus.sessionCount === 1 ? 'session' : 'sessions'} ·{' '}
                {formatDurationMinutes(blockFocus.totalMinutes)}
              </div>
            </div>
            {linkedTask && (
              <div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Linked Task</div>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <CheckSquare size={13} />
                  <span>{linkedTask.title}</span>
                  <span
                    className={`dm-pill ${linkedTask.completed ? 'dm-pill-forest' : 'dm-pill-peach'}`}
                  >
                    {linkedTask.completed ? 'Task Done' : 'Task Pending'}
                  </span>
                </div>
                {taskFocus && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Total task focus: {formatDurationMinutes(taskFocus.totalMinutes)} (
                    {taskFocus.sessionCount} sessions)
                  </div>
                )}
              </div>
            )}
          </div>

          {block.description && (
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
              {block.description}
            </p>
          )}

          <button
            type="button"
            className="dm-btn dm-btn-primary"
            onClick={() => onStartFocus(block)}
          >
            <Timer size={16} />
            <span>Start Pomodoro Session for This Block</span>
          </button>

          <hr className="editorial-rule" />

          <div className="block-detail-actions-grid">
            {block.status !== 'completed' && (
              <button
                type="button"
                className="dm-btn dm-btn-forest dm-btn-sm"
                onClick={() => {
                  onSetStatus(block.id, 'completed');
                  onClose();
                }}
              >
                <CheckCircle2 size={14} />
                <span>Mark Completed</span>
              </button>
            )}

            {block.status !== 'skipped' && (
              <button
                type="button"
                className="dm-btn dm-btn-secondary dm-btn-sm"
                onClick={() => {
                  onSetStatus(block.id, 'skipped');
                  onClose();
                }}
              >
                <SkipForward size={14} />
                <span>Mark Skipped</span>
              </button>
            )}

            {block.status !== 'planned' && (
              <button
                type="button"
                className="dm-btn dm-btn-secondary dm-btn-sm"
                onClick={() => {
                  onSetStatus(block.id, 'planned');
                  onClose();
                }}
              >
                <RotateCcw size={14} />
                <span>Restore Planned</span>
              </button>
            )}

            <button
              type="button"
              className="dm-btn dm-btn-secondary dm-btn-sm"
              onClick={() => onEdit(block)}
            >
              <Pencil size={14} />
              <span>Edit</span>
            </button>

            <button
              type="button"
              className="dm-btn dm-btn-secondary dm-btn-sm"
              onClick={() => onDuplicate(block)}
            >
              <Copy size={14} />
              <span>Duplicate</span>
            </button>

            <button
              type="button"
              className="dm-btn dm-btn-danger dm-btn-sm"
              onClick={() => onDelete(block)}
            >
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          </div>

          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Clock size={12} />
            <span>Block completion and linked task completion remain independent.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
