import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Check, BookOpen } from 'lucide-react';
import { format } from 'date-fns';
import { useJournal } from '../hooks/useJournal';
import { formatDisplayDate, shiftDateKey } from '../utils/dateUtils';
import '../components/journal/Journal.css';

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function Journal() {
  const { journalEntries, datesWithEntries, todayKey, saveJournalEntry } = useJournal();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const storedEntry = journalEntries[selectedDate];
  const [draft, setDraft] = useState(() => storedEntry?.content || '');
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [lastSavedIso, setLastSavedIso] = useState(() => storedEntry?.updatedAt || null);

  const draftRef = useRef(draft);
  const dateRef = useRef(selectedDate);
  const isDirtyRef = useRef(false);
  const timerRef = useRef(null);

  draftRef.current = draft;
  dateRef.current = selectedDate;

  const flushSave = useCallback(
    (targetDate, targetContent) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (!isDirtyRef.current) return;
      const savedAt = saveJournalEntry(targetDate, targetContent);
      isDirtyRef.current = false;
      setLastSavedIso(savedAt);
      setSaveState('saved');
    },
    [saveJournalEntry]
  );

  // Sync draft when switching dates (flushing any unsaved changes first)
  const switchDate = useCallback(
    (nextDate) => {
      if (!nextDate || nextDate === dateRef.current) return;
      flushSave(dateRef.current, draftRef.current);
      setSelectedDate(nextDate);
      const nextStored = journalEntries[nextDate];
      setDraft(nextStored?.content || '');
      setLastSavedIso(nextStored?.updatedAt || null);
      setSaveState(nextStored?.updatedAt ? 'saved' : 'idle');
      isDirtyRef.current = false;
    },
    [flushSave, journalEntries]
  );

  // Also sync if journalEntries changed externally (e.g. JSON import)
  useEffect(() => {
    if (!isDirtyRef.current) {
      const entry = journalEntries[selectedDate];
      setDraft(entry?.content || '');
      setLastSavedIso(entry?.updatedAt || null);
    }
  }, [journalEntries, selectedDate]);

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (isDirtyRef.current) {
        flushSave(dateRef.current, draftRef.current);
      }
    };
  }, [flushSave]);

  const handleChange = (e) => {
    const nextText = e.target.value;
    setDraft(nextText);
    isDirtyRef.current = true;
    setSaveState('saving');

    if (timerRef.current) clearTimeout(timerRef.current);
    const activeDate = selectedDate;
    timerRef.current = setTimeout(() => {
      const savedAt = saveJournalEntry(activeDate, nextText);
      isDirtyRef.current = false;
      setLastSavedIso(savedAt);
      setSaveState('saved');
    }, 450);
  };

  const wordCount = useMemo(() => countWords(draft), [draft]);

  const savedLabel = useMemo(() => {
    if (saveState === 'saving') return 'Saving…';
    if (lastSavedIso) {
      try {
        return `Saved at ${format(new Date(lastSavedIso), 'h:mm a')}`;
      } catch {
        return 'Saved locally';
      }
    }
    return 'Autosaves locally';
  }, [saveState, lastSavedIso]);

  return (
    <div className="journal-page fade-in">
      <header className="page-header">
        <div>
          <h1 className="page-title">My Journal</h1>
          <p className="page-subtitle">
            One quiet page for each day. Thoughts, small observations, or a closing reflection.
          </p>
        </div>

        <div className="journal-date-controls">
          <button
            type="button"
            className={`task-date-mode-btn ${selectedDate === todayKey ? 'active' : ''}`}
            onClick={() => switchDate(todayKey)}
          >
            Today
          </button>

          <div className="task-date-nav-group">
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => switchDate(shiftDateKey(selectedDate, -1))}
              aria-label="Previous journal day"
              title="Previous day"
            >
              <ChevronLeft size={16} />
            </button>

            <input
              type="date"
              className="task-date-picker"
              aria-label="Choose journal date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) switchDate(e.target.value);
              }}
            />

            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => switchDate(shiftDateKey(selectedDate, 1))}
              aria-label="Next journal day"
              title="Next day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="journal-workspace">
        <section className="dm-card journal-sheet" aria-label="Journal entry editor">
          <div className="journal-sheet-header">
            <div>
              <div className="journal-sheet-eyebrow">
                <Calendar size={13} />
                <span>{selectedDate === todayKey ? "Today's Entry" : 'Daily Reflection'}</span>
              </div>
              <h2 className="journal-sheet-date">
                {formatDisplayDate(selectedDate, 'EEEE, MMMM d, yyyy')}
              </h2>
            </div>

            <div className="journal-status-meta">
              <span className={`journal-save-indicator ${saveState}`}>
                {saveState === 'saved' && <Check size={13} />}
                <span>{savedLabel}</span>
              </span>
            </div>
          </div>

          <hr className="editorial-rule" />

          <textarea
            className="journal-textarea"
            placeholder="What's on your mind today?"
            aria-label={`Journal entry for ${formatDisplayDate(selectedDate, 'MMMM d, yyyy')}`}
            value={draft}
            onChange={handleChange}
            onBlur={() => flushSave(selectedDate, draft)}
          />

          <div className="journal-sheet-footer">
            <span className="journal-word-count">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
            <span className="journal-hint">Stored privately in your browser</span>
          </div>
        </section>

        <aside className="dm-card journal-archive" aria-label="Previous journal entries">
          <div className="journal-archive-header">
            <BookOpen size={15} />
            <h3 className="journal-archive-title">Previous Entries</h3>
          </div>

          {datesWithEntries.length === 0 ? (
            <p className="journal-archive-empty">
              Your written entries will appear here so you can revisit past days anytime.
            </p>
          ) : (
            <div className="journal-archive-list">
              {datesWithEntries.map((dateKey) => {
                const entry = journalEntries[dateKey];
                const snippet = entry.content.trim().slice(0, 72);
                const isSelected = dateKey === selectedDate;

                return (
                  <button
                    key={dateKey}
                    type="button"
                    className={`journal-archive-item ${isSelected ? 'active' : ''}`}
                    onClick={() => switchDate(dateKey)}
                  >
                    <div className="journal-archive-date">
                      {dateKey === todayKey ? 'Today' : formatDisplayDate(dateKey, 'MMM d, yyyy')}
                    </div>
                    <div className="journal-archive-snippet">
                      {snippet}
                      {entry.content.trim().length > 72 ? '…' : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
