import type { Task, TaskCollection } from '@/client/tasks/types';

/**
 * Remote task commands (root pattern: `packages/core/commands/remote/resource.ts`;
 * Vikunja source: `pkg/models/tasks.go` CRUD + `pkg/routes/api/v2/tasks.go`).
 * `dbKey` selects the DatabaseManager entry (its operator persists `prepareRecordsOnly`
 * results); the signed-in Vikunja client is resolved from `NetworkManager.getClient(dbKey)`.
 * Skeleton only — bodies land when the commands are wired into the screens.
 */

export type TaskListParams = TaskCollection & { per_page?: number; page?: number };

export type FetchTasksResult = { tasks?: Task[]; error?: unknown };

export const fetchTask = async (dbKey: string, taskId: number, fetchOnly = false): Promise<{ task?: Task; error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.fetchTask');
};

export const fetchTasks = async (dbKey: string, params?: TaskListParams, fetchOnly = false): Promise<FetchTasksResult> => {
  throw new Error('Not implemented: commands/remote/task.fetchTasks');
};

/** Tasks of one project view, in the view's own order (`position` filled by the server). */
export const fetchTasksInView = async (
  dbKey: string,
  projectId: number,
  viewId: number,
  params?: TaskListParams,
  fetchOnly = false,
): Promise<FetchTasksResult> => {
  throw new Error('Not implemented: commands/remote/task.fetchTasksInView');
};

export const createTask = async (dbKey: string, projectId: number, fields: Partial<Task>): Promise<{ task?: Task; error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.createTask');
};

export const updateTask = async (dbKey: string, taskId: number, fields: Partial<Task>): Promise<{ task?: Task; error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.updateTask');
};

export const deleteTask = async (dbKey: string, taskId: number): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.deleteTask');
};

export const restoreTask = async (dbKey: string, taskId: number): Promise<{ task?: Task; error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.restoreTask');
};

export const duplicateTask = async (dbKey: string, taskId: number): Promise<{ task?: Task; error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.duplicateTask');
};

/** `PUT /tasks/{task}/position` — the task's float position within one project view. */
export const updateTaskPosition = async (dbKey: string, taskId: number, projectViewId: number, position: number): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.updateTaskPosition');
};

/** `POST /tasks/{task}/relations` — link this task to `otherTaskId` (e.g. `subtask`). */
export const createTaskRelation = async (
  dbKey: string,
  taskId: number,
  relationKind: string,
  otherTaskId: number,
): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.createTaskRelation');
};

/** `DELETE /tasks/{task}/relations/{relationKind}/{otherTask}`. */
export const deleteTaskRelation = async (
  dbKey: string,
  taskId: number,
  relationKind: string,
  otherTaskId: number,
): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.deleteTaskRelation');
};

export const addTaskLabel = async (dbKey: string, taskId: number, labelId: number): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.addTaskLabel');
};

export const removeTaskLabel = async (dbKey: string, taskId: number, labelId: number): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.removeTaskLabel');
};

export const setTaskAssignees = async (dbKey: string, taskId: number, userIds: number[]): Promise<{ error?: unknown }> => {
  throw new Error('Not implemented: commands/remote/task.setTaskAssignees');
};
