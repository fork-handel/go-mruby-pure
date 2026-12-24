import type Model from '@nozbe/watermelondb/Model';
import type {
    Bucket,
    Label,
    Subscription,
    Task,
    TaskAttachment,
    TaskComment,
    TaskPosition,
    TaskReminder,
    User,
} from '@/client/tasks/types';

export default interface VikunjaTaskModelInterface extends Model {
    remoteId: number;
    title: string;
    description: string | undefined;
    done: boolean;
    doneAt: string | undefined;
    dueDate: string | undefined;
    startDate: string | undefined;
    endDate: string | undefined;
    hexColor: string | undefined;
    identifier: string | undefined;
    taskIndex: number | undefined;
    isFavorite: boolean | undefined;
    isUnread: boolean | undefined;
    percentDone: number | undefined;
    position: number | undefined;
    priority: number | undefined;
    projectId: number;
    repeatAfter: number | undefined;
    repeatMode: number | undefined;
    bucketId: number | undefined;
    coverImageAttachmentId: number | undefined;
    commentCount: number | undefined;
    timeEntriesCount: number | undefined;
    created: string | undefined;
    updated: string | undefined;
    deletedAt: string | undefined;
    createdById: number | undefined;
    deletedById: number | undefined;
    labels: Label[] | null | undefined;
    assignees: User[] | null | undefined;
    reminders: TaskReminder[] | null | undefined;
    relatedTasks: Record<string, Task[] | null> | null | undefined;
    positions: TaskPosition[] | null | undefined;
    buckets: Bucket[] | null | undefined;
    attachments: TaskAttachment[] | null | undefined;
    comments: TaskComment[] | null | undefined;
    reactions: Record<string, User[] | null> | null | undefined;
    subscription: Subscription | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
    toTask(): Task;
}
