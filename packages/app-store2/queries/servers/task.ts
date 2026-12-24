import { Q } from "@nozbe/watermelondb";
import type { Database, Model, Query } from "@nozbe/watermelondb";
import { of as of$ } from "rxjs";
import { switchMap } from "rxjs/operators";

import { MM_TABLES } from "@/constants/database";
import type VikunjaTaskAssigneeModel from "@/database/models/task_assignee";
import type VikunjaTaskBucketModel from "@/database/models/task_bucket";
import type VikunjaTaskLabelModel from "@/database/models/task_label";
import type VikunjaTaskModel from "@/database/models/task";
import type VikunjaTaskPositionModel from "@/database/models/task_position";
import type VikunjaTaskRelationModel from "@/database/models/task_relation";

const {
  TASK,
  TASK_ASSIGNEE,
  TASK_BUCKET,
  TASK_LABEL,
  TASK_POSITION,
  TASK_RELATION,
} = MM_TABLES.SERVER;

/**
 * Read side for Vikunja tasks (root pattern: `packages/core/queries/servers/resource.ts`).
 * Commands orchestrate; screens bind these observables via withObservables.
 * Local ids are WatermelonDB ids (`String(remote_id)`).
 */

const TASK_LIST_COLUMNS = [
  "title",
  "done",
  "description",
  "due_date",
  "priority",
  "is_favorite",
  "labels",
  "related_tasks",
  "position",
  "project_id",
  "repeat_after",
  "start_date",
  "end_date",
  "percent_done",
  "hex_color",
  "identifier",
  "task_index",
  "bucket_id",
  "created",
  "updated",
];

export const getTaskById = async (
  database: Database,
  taskId: string,
): Promise<VikunjaTaskModel | undefined> => {
  try {
    return await database.get<VikunjaTaskModel>(TASK).find(taskId);
  } catch {
    return undefined;
  }
};

export const observeTask = (database: Database, taskId: string) =>
  database
    .get<VikunjaTaskModel>(TASK)
    .query(Q.where("id", taskId), Q.take(1))
    .observe()
    .pipe(
      switchMap((
        result,
      ) => (result.length ? result[0].observe() : of$(undefined))),
    );

export const queryTasksInProject = (database: Database, projectId: string) =>
  database.get<VikunjaTaskModel>(TASK).query(
    Q.where("project_id", Number(projectId)),
    Q.sortBy("position", Q.asc),
  );

export const observeTasksInProject = (database: Database, projectId: string) =>
  queryTasksInProject(database, projectId).observeWithColumns(
    TASK_LIST_COLUMNS,
  );

export const observeAllTasks = (database: Database) =>
  database.get<VikunjaTaskModel>(TASK).query(Q.sortBy("position", Q.asc))
    .observeWithColumns(TASK_LIST_COLUMNS);

export const queryOpenTasks = (database: Database) =>
  database.get<VikunjaTaskModel>(TASK).query(
    Q.where("done", false),
    Q.sortBy("due_date", Q.asc),
  );

export const observeOpenTasks = (database: Database) =>
  queryOpenTasks(database).observeWithColumns(TASK_LIST_COLUMNS);

export const queryDoneTasks = (database: Database) =>
  database.get<VikunjaTaskModel>(TASK).query(
    Q.where("done", true),
    Q.sortBy("done_at", Q.desc),
  );

export const observeDoneTasks = (database: Database) =>
  queryDoneTasks(database).observeWithColumns(TASK_LIST_COLUMNS);

export const queryFavoriteTasks = (database: Database) =>
  database.get<VikunjaTaskModel>(TASK).query(
    Q.where("is_favorite", true),
    Q.sortBy("due_date", Q.asc),
  );

export const observeFavoriteTasks = (database: Database) =>
  queryFavoriteTasks(database).observeWithColumns(TASK_LIST_COLUMNS);

/** Open tasks due on or before `isoDate` (Today view: due_date <= today, unset dates excluded by the caller filter). */
export const queryTasksDueOnOrBefore = (database: Database, isoDate: string) =>
  database
    .get<VikunjaTaskModel>(TASK)
    .query(
      Q.where("done", false),
      Q.where("due_date", Q.lte(isoDate)),
      Q.sortBy("due_date", Q.asc),
    );

export const queryRepeatingTasks = (database: Database) =>
  database.get<VikunjaTaskModel>(TASK).query(
    Q.where("repeat_after", Q.gt(0)),
    Q.sortBy("due_date", Q.asc),
  );

export const prepareDeleteTask = async (
  task: VikunjaTaskModel,
): Promise<Model[]> => {
  try {
    const prepared: Model[] = [task.prepareDestroyPermanently()];
    const joins: Array<Query<Model>> = [
      task.database.get(TASK_LABEL).query(Q.where("task_id", task.id)),
      task.database.get(TASK_ASSIGNEE).query(Q.where("task_id", task.id)),
      task.database.get(TASK_RELATION).query(Q.where("task_id", task.id)),
      task.database.get(TASK_RELATION).query(
        Q.where("other_task_id", String(task.remoteId)),
      ),
      task.database.get(TASK_POSITION).query(Q.where("task_id", task.id)),
      task.database.get(TASK_BUCKET).query(Q.where("task_id", task.id)),
    ];
    for (const q of joins) {
      const rows = await q.fetch().catch(() => []);
      prepared.push(...rows.map((r) => r.prepareDestroyPermanently()));
    }
    return prepared;
  } catch {
    return [];
  }
};

// --- joins ---

export const queryTaskLabelsForTask = (
  database: Database,
  taskId: string,
): Query<VikunjaTaskLabelModel> =>
  database.get<VikunjaTaskLabelModel>(TASK_LABEL).query(
    Q.where("task_id", taskId),
  );

export const queryTaskLabelsForLabel = (
  database: Database,
  labelId: string,
): Query<VikunjaTaskLabelModel> =>
  database.get<VikunjaTaskLabelModel>(TASK_LABEL).query(
    Q.where("label_id", labelId),
  );

export const queryTaskAssigneesForTask = (
  database: Database,
  taskId: string,
): Query<VikunjaTaskAssigneeModel> =>
  database.get<VikunjaTaskAssigneeModel>(TASK_ASSIGNEE).query(
    Q.where("task_id", taskId),
  );

export const queryTaskRelationsForTask = (
  database: Database,
  taskId: string,
): Query<VikunjaTaskRelationModel> =>
  database.get<VikunjaTaskRelationModel>(TASK_RELATION).query(
    Q.where("task_id", taskId),
  );

export const queryTaskRelationsToTask = (
  database: Database,
  taskId: string,
): Query<VikunjaTaskRelationModel> =>
  database.get<VikunjaTaskRelationModel>(TASK_RELATION).query(
    Q.where("other_task_id", taskId),
  );

export const querySubtasksOfTask = (
  database: Database,
  taskId: string,
): Query<VikunjaTaskRelationModel> =>
  database
    .get<VikunjaTaskRelationModel>(TASK_RELATION)
    .query(Q.where("task_id", taskId), Q.where("relation_kind", "subtask"));

export const queryTaskPositionsInView = (
  database: Database,
  projectViewId: string,
): Query<VikunjaTaskPositionModel> =>
  database.get<VikunjaTaskPositionModel>(TASK_POSITION).query(
    Q.where("project_view_id", projectViewId),
  );

export const observeTaskPositionsInView = (
  database: Database,
  projectViewId: string,
) =>
  queryTaskPositionsInView(database, projectViewId).observeWithColumns([
    "position",
  ]);

export const queryTaskPosition = (
  database: Database,
  taskId: string,
  projectViewId: string,
): Query<VikunjaTaskPositionModel> =>
  database
    .get<VikunjaTaskPositionModel>(TASK_POSITION)
    .query(
      Q.where("task_id", taskId),
      Q.where("project_view_id", projectViewId),
      Q.take(1),
    );

export const queryTaskBucketsForTask = (
  database: Database,
  taskId: string,
): Query<VikunjaTaskBucketModel> =>
  database.get<VikunjaTaskBucketModel>(TASK_BUCKET).query(
    Q.where("task_id", taskId),
  );
