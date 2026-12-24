import type { Database, Model, Query } from '@nozbe/watermelondb';
import type { Observable } from 'rxjs';

import type VikunjaTaskAssigneeModel from '@/database/models/task_assignee';
import type VikunjaTaskBucketModel from '@/database/models/task_bucket';
import type VikunjaTaskLabelModel from '@/database/models/task_label';
import type VikunjaTaskModel from '@/database/models/task';
import type VikunjaTaskPositionModel from '@/database/models/task_position';
import type VikunjaTaskRelationModel from '@/database/models/task_relation';

/**
 * Read side for tasks (root pattern: `packages/core/queries/servers/resource.ts`).
 * Local ids are WatermelonDB ids (`String(remote_id)`); remote Vikunja ids live on `remoteId`.
 * Skeleton only — implementations land with the commands wiring.
 */

export const getTaskById = async (database: Database, taskId: string): Promise<VikunjaTaskModel | undefined> => {
  throw new Error('Not implemented: queries/servers/task.getTaskById');
};

export const observeTask = (database: Database, taskId: string): Observable<VikunjaTaskModel | undefined> => {
  throw new Error('Not implemented: queries/servers/task.observeTask');
};

export const queryTasksInProject = (database: Database, projectId: string): Query<VikunjaTaskModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTasksInProject');
};

export const observeTasksInProject = (database: Database, projectId: string): Observable<VikunjaTaskModel[]> => {
  throw new Error('Not implemented: queries/servers/task.observeTasksInProject');
};

export const queryOpenTasks = (database: Database): Query<VikunjaTaskModel> => {
  throw new Error('Not implemented: queries/servers/task.queryOpenTasks');
};

export const observeOpenTasks = (database: Database): Observable<VikunjaTaskModel[]> => {
  throw new Error('Not implemented: queries/servers/task.observeOpenTasks');
};

export const queryDoneTasks = (database: Database): Query<VikunjaTaskModel> => {
  throw new Error('Not implemented: queries/servers/task.queryDoneTasks');
};

export const observeDoneTasks = (database: Database): Observable<VikunjaTaskModel[]> => {
  throw new Error('Not implemented: queries/servers/task.observeDoneTasks');
};

export const queryFavoriteTasks = (database: Database): Query<VikunjaTaskModel> => {
  throw new Error('Not implemented: queries/servers/task.queryFavoriteTasks');
};

export const observeFavoriteTasks = (database: Database): Observable<VikunjaTaskModel[]> => {
  throw new Error('Not implemented: queries/servers/task.observeFavoriteTasks');
};

/** Open tasks due on or before `isoDate` (the app's Today/Scheduled views, by `due_date`). */
export const queryTasksDueOnOrBefore = (database: Database, isoDate: string): Query<VikunjaTaskModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTasksDueOnOrBefore');
};

export const queryRepeatingTasks = (database: Database): Query<VikunjaTaskModel> => {
  throw new Error('Not implemented: queries/servers/task.queryRepeatingTasks');
};

export const prepareDeleteTask = async (task: VikunjaTaskModel): Promise<Model[]> => {
  throw new Error('Not implemented: queries/servers/task.prepareDeleteTask');
};

// --- joins ---

export const queryTaskLabelsForTask = (database: Database, taskId: string): Query<VikunjaTaskLabelModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskLabelsForTask');
};

export const queryTaskLabelsForLabel = (database: Database, labelId: string): Query<VikunjaTaskLabelModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskLabelsForLabel');
};

export const queryTaskAssigneesForTask = (database: Database, taskId: string): Query<VikunjaTaskAssigneeModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskAssigneesForTask');
};

export const queryTaskRelationsForTask = (database: Database, taskId: string): Query<VikunjaTaskRelationModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskRelationsForTask');
};

/** Relations where this task is the `other` task (e.g. its parenttask row). */
export const queryTaskRelationsToTask = (database: Database, taskId: string): Query<VikunjaTaskRelationModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskRelationsToTask');
};

export const querySubtasksOfTask = (database: Database, taskId: string): Query<VikunjaTaskRelationModel> => {
  throw new Error('Not implemented: queries/servers/task.querySubtasksOfTask');
};

export const queryTaskPositionsInView = (database: Database, projectViewId: string): Query<VikunjaTaskPositionModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskPositionsInView');
};

export const observeTaskPositionsInView = (database: Database, projectViewId: string): Observable<VikunjaTaskPositionModel[]> => {
  throw new Error('Not implemented: queries/servers/task.observeTaskPositionsInView');
};

export const queryTaskPosition = (database: Database, taskId: string, projectViewId: string): Query<VikunjaTaskPositionModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskPosition');
};

export const queryTaskBucketsForTask = (database: Database, taskId: string): Query<VikunjaTaskBucketModel> => {
  throw new Error('Not implemented: queries/servers/task.queryTaskBucketsForTask');
};
