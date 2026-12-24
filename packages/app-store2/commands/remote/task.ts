import type {Model} from '@nozbe/watermelondb';

import type {Task, TaskCollection} from '@/client/tasks/types';
import DatabaseManager from '@/database/manager';
import {
    getTaskById,
    prepareDeleteTask,
    queryTaskAssigneesForTask,
    queryTaskLabelsForTask,
    queryTaskRelationsForTask,
} from '@/queries/servers/task';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';
import NetworkManager from '@/managers/network_manager';

import type ServerDataOperator from '@/database/operator/server_data_operator';

export type TaskListParams = TaskCollection & {
    per_page?: number;
    page?: number;
};

export type FetchTasksResult = {tasks?: Task[]; error?: unknown};

/**
 * Remote Vikunja task commands (root pattern: `commands/remote/task.ts`).
 * The client and operator are resolved internally from `dbKey`
 * (`NetworkManager.getClient` / `DatabaseManager`), reads that need the
 * database go through `queries/servers/task`, and every catch logs
 * `logDebug('error on <fn>', getFullErrorMessage(error))` before returning `{error}`.
 */

const collectPrepared = async (operator: ServerDataOperator, tasks: Task[], viewId?: number): Promise<Model[]> => {
    const prepared: Model[] = [];
    if (tasks.length) {
        prepared.push(
            ...(await operator.handleTasks({
                tasks: tasks as never[],
                prepareRecordsOnly: true,
            })),
        );
        prepared.push(
            ...(await operator.handleTaskLabels({
                items: tasks.flatMap((t) =>
                    (t.labels ?? []).map((label) => ({
                        task_id: String(t.id),
                        label_id: String(label.id),
                        created: label.created,
                    })),
                ),
                prepareRecordsOnly: true,
            })),
        );
        prepared.push(
            ...(await operator.handleTaskRelations({
                items: tasks.flatMap((t) =>
                    Object.entries(t.related_tasks ?? {}).flatMap(
                        ([kind, others]) =>
                            (others ?? []).map((other) => ({
                                task_id: String(t.id),
                                other_task_id: String(other.id),
                                relation_kind: kind,
                                created: t.updated,
                                created_by: t.created_by,
                            })) as never,
                    ),
                ),
                prepareRecordsOnly: true,
            })),
        );
        if (viewId !== undefined) {
            prepared.push(
                ...(await operator.handleTaskPositions({
                    items: tasks.map((t) => ({
                        task_id: String(t.id),
                        project_view_id: String(viewId),
                        position: t.position ?? 0,
                    })),
                    prepareRecordsOnly: true,
                })),
            );
        }
    }
    return prepared;
};

export const fetchTask = async (
    dbKey: string,
    taskId: number,
    fetchOnly = false,
): Promise<{task?: Task; error?: unknown}> => {
    try {
        const task = await NetworkManager.getClient(dbKey).getTask(taskId);
        if (!fetchOnly && task) {
            const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
            await operator.batchRecords(await collectPrepared(operator, [task]), 'fetchTask');
        }
        return {task};
    } catch (error) {
        logDebug('error on fetchTask', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchTasks = async (
    dbKey: string,
    params?: TaskListParams,
    fetchOnly = false,
): Promise<FetchTasksResult> => {
    try {
        const client = NetworkManager.getClient(dbKey);
        const query: Record<string, string> = {};
        if (params?.filter) query.filter = params.filter;
        if (params?.sort_by?.length) query.sort_by = params.sort_by.join(',');
        if (params?.order_by?.length) query.order_by = params.order_by[0];
        if (params?.s) query.s = params.s;
        const tasks = await client.listTasks(query);
        if (!fetchOnly && tasks.length) {
            const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
            await operator.batchRecords(await collectPrepared(operator, tasks), 'fetchTasks');
        }
        return {tasks};
    } catch (error) {
        logDebug('error on fetchTasks', getFullErrorMessage(error));
        return {error};
    }
};

/** Tasks of one project view, in the view's own order (`position` filled by the server and persisted per-view). */
export const fetchTasksInView = async (
    dbKey: string,
    projectId: number,
    viewId: number,
    params?: TaskListParams,
    fetchOnly = false,
): Promise<FetchTasksResult> => {
    try {
        const query: Record<string, string> = {};
        if (params?.filter) query.filter = params.filter;
        const tasks = await NetworkManager.getClient(dbKey).inView(projectId, viewId, query);
        if (!fetchOnly && tasks.length) {
            const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
            await operator.batchRecords(await collectPrepared(operator, tasks, viewId), 'fetchTasksInView');
        }
        return {tasks};
    } catch (error) {
        logDebug('error on fetchTasksInView', getFullErrorMessage(error));
        return {error};
    }
};

/** Sync trigger for a named app view (inbox/today/scheduled/pinboard/all-items/repeating/completed), as the old `VIEWS` loaders dispatched. */
export const fetchTasksForView = async (dbKey: string, view: string, fetchOnly = false): Promise<FetchTasksResult> => {
    try {
        const client = NetworkManager.getClient(dbKey);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        let tasks: Task[] = [];
        let viewId: number | undefined;

        switch (view) {
            case 'inbox': {
                const inbox = await client.inbox();
                if (!inbox) return {tasks};
                const list = inbox.views?.find((v) => v.view_kind === 'list');
                viewId = list?.id;
                tasks = await client.inProject(inbox);
                if (!fetchOnly) {
                    await operator.batchRecords(
                        await operator.handleProjects({
                            projects: [inbox] as never[],
                            prepareRecordsOnly: true,
                        }),
                        'fetchTasksForView',
                    );
                }
                break;
            }
            case 'completed':
                tasks = await client.done();
                break;
            case 'all-items':
                tasks = await client.open('due_date');
                break;
            default:
                tasks = await client.open('due_date');
                break;
        }

        if (!fetchOnly && tasks.length) {
            await operator.batchRecords(await collectPrepared(operator, tasks, viewId), 'fetchTasksForView');
        }
        return {tasks};
    } catch (error) {
        logDebug('error on fetchTasksForView', getFullErrorMessage(error));
        return {error};
    }
};

export const createTask = async (
    dbKey: string,
    projectId: number,
    fields: Partial<Task>,
): Promise<{task?: Task; error?: unknown}> => {
    try {
        const task = await NetworkManager.getClient(dbKey).create(projectId, fields);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(await collectPrepared(operator, [task]), 'createTask');
        return {task};
    } catch (error) {
        logDebug('error on createTask', getFullErrorMessage(error));
        return {error};
    }
};

/** Quick Add's submit: a title into the Inbox project. */
export const createTaskInInbox = async (dbKey: string, title: string): Promise<{task?: Task; error?: unknown}> => {
    try {
        const client = NetworkManager.getClient(dbKey);
        const inbox = await client.inbox();
        if (!inbox?.id) {
            throw new Error('There is no Inbox project to add the task to');
        }
        return createTask(dbKey, inbox.id, {title});
    } catch (error) {
        logDebug('error on createTaskInInbox', getFullErrorMessage(error));
        return {error};
    }
};

export const updateTask = async (
    dbKey: string,
    taskId: number,
    fields: Partial<Task>,
): Promise<{task?: Task; error?: unknown}> => {
    try {
        const task = await NetworkManager.getClient(dbKey).patch(taskId, fields);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(await collectPrepared(operator, [task]), 'updateTask');
        return {task};
    } catch (error) {
        logDebug('error on updateTask', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteTask = async (dbKey: string, taskId: number): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).remove(taskId);
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const row = await getTaskById(database, String(taskId));
        if (row) {
            await operator.batchRecords(await prepareDeleteTask(row), 'deleteTask');
        }
        return {};
    } catch (error) {
        logDebug('error on deleteTask', getFullErrorMessage(error));
        return {error};
    }
};

export const restoreTask = async (dbKey: string, taskId: number): Promise<{task?: Task; error?: unknown}> => {
    try {
        const task = await NetworkManager.getClient(dbKey).restore(taskId);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(await collectPrepared(operator, [task]), 'restoreTask');
        return {task};
    } catch (error) {
        logDebug('error on restoreTask', getFullErrorMessage(error));
        return {error};
    }
};

export const duplicateTask = async (dbKey: string, taskId: number): Promise<{task?: Task; error?: unknown}> => {
    try {
        const task = await NetworkManager.getClient(dbKey).duplicate(taskId);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(await collectPrepared(operator, [task]), 'duplicateTask');
        return {task};
    } catch (error) {
        logDebug('error on duplicateTask', getFullErrorMessage(error));
        return {error};
    }
};

/** `PUT /tasks/{task}/position` — the task's float position within one project view. */
export const updateTaskPosition = async (
    dbKey: string,
    taskId: number,
    projectViewId: number,
    position: number,
): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).reposition(taskId, projectViewId, position);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(
            await operator.handleTaskPositions({
                items: [
                    {
                        task_id: String(taskId),
                        project_view_id: String(projectViewId),
                        position,
                    },
                ],
                prepareRecordsOnly: true,
            }),
            'updateTaskPosition',
        );
        return {};
    } catch (error) {
        logDebug('error on updateTaskPosition', getFullErrorMessage(error));
        return {error};
    }
};

/** `POST /tasks/{task}/relations` — link this task to `otherTaskId` (e.g. `subtask`). */
export const createTaskRelation = async (
    dbKey: string,
    taskId: number,
    relationKind: string,
    otherTaskId: number,
): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).createRelation(taskId, relationKind, otherTaskId);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(
            await operator.handleTaskRelations({
                items: [
                    {
                        task_id: String(taskId),
                        other_task_id: String(otherTaskId),
                        relation_kind: relationKind,
                    } as never,
                ],
                prepareRecordsOnly: true,
            }),
            'createTaskRelation',
        );
        return {};
    } catch (error) {
        logDebug('error on createTaskRelation', getFullErrorMessage(error));
        return {error};
    }
};

/** `DELETE /tasks/{task}/relations/{relationKind}/{otherTask}`. */
export const deleteTaskRelation = async (
    dbKey: string,
    taskId: number,
    relationKind: string,
    otherTaskId: number,
): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).deleteRelation(taskId, relationKind, otherTaskId);
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const rows = await queryTaskRelationsForTask(database, String(taskId)).fetch();
        const doomed = rows.filter((r) => r.relationKind === relationKind && r.otherTaskId === String(otherTaskId));
        if (doomed.length) {
            await operator.batchRecords(
                doomed.map((r) => r.prepareDestroyPermanently()),
                'deleteTaskRelation',
            );
        }
        return {};
    } catch (error) {
        logDebug('error on deleteTaskRelation', getFullErrorMessage(error));
        return {error};
    }
};

export const addTaskLabel = async (dbKey: string, taskId: number, labelId: number): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).addLabel(taskId, labelId);
        const {operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        await operator.batchRecords(
            await operator.handleTaskLabels({
                items: [{task_id: String(taskId), label_id: String(labelId)}],
                prepareRecordsOnly: true,
            }),
            'addTaskLabel',
        );
        return {};
    } catch (error) {
        logDebug('error on addTaskLabel', getFullErrorMessage(error));
        return {error};
    }
};

export const removeTaskLabel = async (dbKey: string, taskId: number, labelId: number): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).removeLabel(taskId, labelId);
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const rows = await queryTaskLabelsForTask(database, String(taskId)).fetch();
        const doomed = rows.filter((r) => r.labelId === String(labelId));
        if (doomed.length) {
            await operator.batchRecords(
                doomed.map((r) => r.prepareDestroyPermanently()),
                'removeTaskLabel',
            );
        }
        return {};
    } catch (error) {
        logDebug('error on removeTaskLabel', getFullErrorMessage(error));
        return {error};
    }
};

export const setTaskAssignees = async (
    dbKey: string,
    taskId: number,
    userIds: number[],
): Promise<{error?: unknown}> => {
    try {
        await NetworkManager.getClient(dbKey).setAssignees(taskId, userIds);
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const existing = await queryTaskAssigneesForTask(database, String(taskId)).fetch();
        const prepared = [
            ...existing.map((r) => r.prepareDestroyPermanently()),
            ...(await operator.handleTaskAssignees({
                items: userIds.map((userId) => ({
                    task_id: String(taskId),
                    user_id: String(userId),
                })),
                prepareRecordsOnly: true,
            })),
        ];
        await operator.batchRecords(prepared, 'setTaskAssignees');
        return {};
    } catch (error) {
        logDebug('error on setTaskAssignees', getFullErrorMessage(error));
        return {error};
    }
};
