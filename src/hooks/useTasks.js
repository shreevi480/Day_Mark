import { useMemo } from 'react';
import { useDaymark } from '../context/DaymarkContext';

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

export function sortTasks(list) {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const rankDiff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
    if (rankDiff !== 0) return rankDiff;
    return a.dueDate.localeCompare(b.dueDate);
  });
}

export function useTasks() {
  const { tasks, todayKey, addTask, updateTask, toggleTaskCompletion, deleteTask } = useDaymark();

  const todayTasks = useMemo(
    () => sortTasks(tasks.filter((t) => t.dueDate === todayKey)),
    [tasks, todayKey]
  );

  return {
    tasks,
    todayTasks,
    todayKey,
    addTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
  };
}
