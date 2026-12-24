import DatabaseManager from '@/database/manager';
import {getTaskById, queryTaskRelationsForTask} from '@/queries/servers/task';
import {logError} from '@/utils/log';

/**
 * Local Vikunja task commands: database-only optimistic writes applied before
 * the remote command confirms (root pattern: `commands/local/*`).
 */

export type TaskMove = {
    taskId: string;
    parentTaskId: string | null;
    projectViewId?: string;
    position?: number;
};

/** Reparent + reposition in the local DB only (TaskRelation + TaskPosition rows, plus the task row's cached fields). */
export const moveTaskLocally = async (dbKey: string, move: TaskMove): Promise<{error?: unknown}> => {
    try {
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const task = await getTaskById(database, move.taskId);
        if (!task) throw new Error('Task not found');

        const prepared: import('@nozbe/watermelondb').Model[] = [
            task.prepareUpdate((row) => {
                if (move.position !== undefined) row.position = move.position;
                row.relatedTasks = {
                    ...(row.relatedTasks ?? {}),
                    parenttask: move.parentTaskId === null ? null : ([{id: Number(move.parentTaskId)}] as never),
                };
            }),
        ];

        const existing = await queryTaskRelationsForTask(database, move.taskId).fetch();
        const doomed = existing.filter((r) => r.relationKind === 'parenttask');
        prepared.push(...doomed.map((r) => r.prepareDestroyPermanently()));

        if (move.parentTaskId !== null) {
            prepared.push(
                ...(await operator.handleTaskRelations({
                    items: [
                        {
                            task_id: move.taskId,
                            other_task_id: move.parentTaskId,
                            relation_kind: 'parenttask',
                        } as never,
                    ],
                    prepareRecordsOnly: true,
                })),
            );
        }
        if (move.projectViewId && move.position !== undefined) {
            prepared.push(
                ...(await operator.handleTaskPositions({
                    items: [
                        {
                            task_id: move.taskId,
                            project_view_id: move.projectViewId,
                            position: move.position,
                        },
                    ],
                    prepareRecordsOnly: true,
                })),
            );
        }

        await operator.batchRecords(prepared, 'moveTaskLocally');
        return {};
    } catch (error) {
        logError('Failed moveTaskLocally', error);
        return {error};
    }
};

/** Mark done/undone locally (`done` column only; the remote PATCH follows). */
export const setTaskDoneLocally = async (dbKey: string, taskId: string, done: boolean): Promise<{error?: unknown}> => {
    try {
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const task = await getTaskById(database, taskId);
        if (!task) throw new Error('Task not found');
        await operator.batchRecords(
            [
                task.prepareUpdate((row) => {
                    row.done = done;
                }),
            ],
            'setTaskDoneLocally',
        );
        return {};
    } catch (error) {
        logError('Failed setTaskDoneLocally', error);
        return {error};
    }
};

export const setTaskFavoriteLocally = async (
    dbKey: string,
    taskId: string,
    isFavorite: boolean,
): Promise<{error?: unknown}> => {
    try {
        const {database, operator} = DatabaseManager.getDatabaseAndOperator(dbKey);
        const task = await getTaskById(database, taskId);
        if (!task) throw new Error('Task not found');
        await operator.batchRecords(
            [
                task.prepareUpdate((row) => {
                    row.isFavorite = isFavorite;
                }),
            ],
            'setTaskFavoriteLocally',
        );
        return {};
    } catch (error) {
        logError('Failed setTaskFavoriteLocally', error);
        return {error};
    }
};
