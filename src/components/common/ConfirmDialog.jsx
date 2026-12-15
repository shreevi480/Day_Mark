import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import './Common.css';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="dm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="dm-modal dm-card fade-in">
        <div className="dm-modal-header">
          <div className="dm-modal-title-wrap">
            <span className={`dm-modal-icon ${tone}`}>
              <AlertTriangle size={18} />
            </span>
            <h3 id="confirm-dialog-title" className="dm-modal-title">
              {title}
            </h3>
          </div>
          <button type="button" className="dm-icon-btn" onClick={onCancel} aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>
        <p className="dm-modal-message">{message}</p>
        <div className="dm-modal-actions">
          <button type="button" className="dm-btn dm-btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`dm-btn ${tone === 'danger' ? 'dm-btn-danger' : 'dm-btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
