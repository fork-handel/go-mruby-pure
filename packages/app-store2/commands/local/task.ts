/**
 * Local (database-only) task commands: optimistic writes applied before the remote
 * command confirms, mirroring `packages/core/commands/local/*`.
 * Skeleton only — see `commands/remote/task.ts`.
 */

export type TaskMove = {
  taskId: string;
  parentTaskId: string | null;
  projectViewId?: string;
  position?: number;
};

/** Reparent + reposition in the local DB only (TaskRelation + TaskPosition rows). */
export const moveTaskLocally = async (dbKey: string, move: TaskMove): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/local/task.moveTaskLocally');
};

/** Mark done/undone locally (`done` column only; the remote PATCH follows). */
export const setTaskDoneLocally = async (dbKey: string, taskId: string, done: boolean): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/local/task.setTaskDoneLocally');
};

export const setTaskFavoriteLocally = async (dbKey: string, taskId: string, isFavorite: boolean): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/local/task.setTaskFavoriteLocally');
};
