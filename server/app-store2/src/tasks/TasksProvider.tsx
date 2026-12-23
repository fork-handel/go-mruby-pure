import { createContext, useContext, type ReactNode } from 'react';

import type { Store } from '../wopi';
import { useTasks } from './useTasks';

type TasksState = ReturnType<typeof useTasks> & { origin: string };

const TasksContext = createContext<TasksState | null>(null);

/** The tasks of this launch, kept above the screens so a dialog route acts on the same state the list shows. */
export function TasksProvider({ store, children }: { store: Store; children: ReactNode }) {
  const tasks = useTasks(store.token, store.info.userId);
  return <TasksContext.Provider value={{ ...tasks, origin: store.postMessageOrigin || '*' }}>{children}</TasksContext.Provider>;
}

export function useTasksContext() {
  const state = useContext(TasksContext);
  if (!state) throw new Error('useTasksContext outside TasksProvider');
  return state;
}
