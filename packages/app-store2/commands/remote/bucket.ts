import type {Bucket} from '@/client/tasks/types';

/**
 * Remote bucket commands (Vikunja: `pkg/models/kanban.go`, `pkg/models/kanban_task_bucket.go`).
 * Skeleton only — see `commands/remote/task.ts`.
 */

export const fetchBucketsInView = async (
    dbKey: string,
    projectId: number,
    viewId: number,
    fetchOnly = false,
): Promise<{buckets?: Bucket[]; error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/bucket.fetchBucketsInView');
};

/** `PUT /projects/{p}/views/{v}/buckets/{b}/tasks` — move a task into a bucket (may flip `done`). */
export const moveTaskToBucket = async (
    dbKey: string,
    projectId: number,
    viewId: number,
    bucketId: number,
    taskId: number,
): Promise<{error?: unknown}> => {
    throw new Error('Not implemented: commands/remote/bucket.moveTaskToBucket');
};
