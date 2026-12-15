import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, Trash2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useDaymark } from '../../context/DaymarkContext';
import { ConfirmDialog } from './ConfirmDialog';
import './Common.css';

export function DataBackupModal({ open, onClose }) {
  const {
    habits,
    tasks,
    journalEntries,
    timeBlocks,
    pomodoroSessions,
    exportBackup,
    importBackup,
    resetAllData,
  } = useDaymark();
  const fileInputRef = useRef(null);
  const [pendingImportText, setPendingImportText] = useState(null);
  const [pendingImportName, setPendingImportName] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
      setPendingImportText(null);
      setPendingImportName('');
      return undefined;
    }
    const handleKey = (e) => {
      if (e.key === 'Escape' && !pendingImportText && !confirmClearOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, pendingImportText, confirmClearOpen]);

  if (!open) return null;

  const activeHabitsCount = habits.filter((h) => !h.deletedAt).length;
  const journalCount = Object.values(journalEntries).filter((e) => e?.content?.trim()).length;

  const handleFileSelect = (e) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        // Pre-validate before asking confirmation
        const text = String(reader.result || '');
        JSON.parse(text);
        setPendingImportText(text);
        setPendingImportName(file.name);
      } catch {
        setErrorMsg('The selected file is not valid JSON.');
      }
    };
    reader.onerror = () => {
      setErrorMsg('Unable to read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!pendingImportText) return;
    try {
      importBackup(pendingImportText);
      setPendingImportText(null);
      setPendingImportName('');
      setErrorMsg('');
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to import backup.');
      setPendingImportText(null);
    }
  };

  const handleConfirmClear = () => {
    resetAllData();
    setConfirmClearOpen(false);
    onClose();
  };

  return (
    <>
      <div className="dm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="backup-modal-title">
        <div className="dm-modal dm-card fade-in" style={{ maxWidth: 490 }}>
          <div className="dm-modal-header">
            <h3 id="backup-modal-title" className="dm-modal-title">
              Backup &amp; Local Data
            </h3>
            <button type="button" className="dm-icon-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <p className="dm-modal-message" style={{ marginBottom: 16 }}>
            All of your Daymark habits, tasks, journal pages, and history are saved locally in this browser.
            Export a JSON backup periodically to keep a personal copy.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: 8,
              padding: '12px 10px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
              marginBottom: 18,
              textAlign: 'center',
            }}
          >
            <div>
              <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '1.35rem' }}>{activeHabitsCount}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Habits</div>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '1.35rem' }}>{tasks.length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Tasks</div>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '1.35rem' }}>{timeBlocks.length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Blocks</div>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '1.35rem' }}>{pomodoroSessions.length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Focus</div>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-editorial)', fontSize: '1.35rem' }}>{journalCount}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Journal</div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--cherry-surface)',
                border: '1px solid var(--cherry-border)',
                color: 'var(--cherry-rose)',
                fontSize: '0.85rem',
                marginBottom: 14,
              }}
            >
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="dm-btn dm-btn-primary" onClick={exportBackup}>
              <Download size={16} />
              <span>Export All Data as JSON</span>
            </button>

            <button
              type="button"
              className="dm-btn dm-btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              <span>Import JSON Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />

            <hr className="editorial-rule" style={{ margin: '6px 0' }} />

            <button
              type="button"
              className="dm-btn dm-btn-danger"
              onClick={() => setConfirmClearOpen(true)}
            >
              <Trash2 size={16} />
              <span>Clear All Application Data</span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingImportText)}
        title="Restore from backup?"
        message={`Importing "${pendingImportName}" will replace your current habits, tasks, journal entries, and historical snapshots. This cannot be undone.`}
        confirmLabel="Overwrite & Restore"
        tone="primary"
        onConfirm={handleConfirmImport}
        onCancel={() => {
          setPendingImportText(null);
          setPendingImportName('');
        }}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all Daymark data?"
        message="This will permanently erase all habits, completion records, tasks, and journal entries stored in this browser. Consider exporting a JSON backup first."
        confirmLabel="Erase Everything"
        tone="danger"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </>
  );
}
