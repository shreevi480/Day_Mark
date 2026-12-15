import { useMemo } from 'react';
import { useDaymark } from '../context/DaymarkContext';

export function useJournal() {
  const { journalEntries, todayKey, saveJournalEntry } = useDaymark();

  const datesWithEntries = useMemo(
    () =>
      Object.keys(journalEntries)
        .filter((d) => journalEntries[d]?.content?.trim().length > 0)
        .sort((a, b) => b.localeCompare(a)),
    [journalEntries]
  );

  return {
    journalEntries,
    datesWithEntries,
    todayKey,
    saveJournalEntry,
  };
}
