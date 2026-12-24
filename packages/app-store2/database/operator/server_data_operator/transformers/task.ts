import type {Task} from '@/client/tasks/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaTaskModel from '@/database/models/task';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawTask = Task & {remote_id?: number};

const {TASK} = MM_TABLES.SERVER;

export const transformTaskRecord = ({action, database, value}: TransformerArgs<VikunjaTaskModel, RawTask>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaTaskModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? raw.id!;
        record.title = raw.title ?? '';
        record.description = raw.description;
        record.done = raw.done ?? false;
        record.doneAt = raw.done_at;
        record.dueDate = raw.due_date;
        record.startDate = raw.start_date;
        record.endDate = raw.end_date;
        record.hexColor = raw.hex_color;
        record.identifier = raw.identifier;
        record.taskIndex = raw.index;
        record.isFavorite = raw.is_favorite;
        record.isUnread = raw.is_unread;
        record.percentDone = raw.percent_done;
        record.position = raw.position;
        record.priority = raw.priority;
        record.projectId = raw.project_id!;
        record.repeatAfter = raw.repeat_after;
        record.repeatMode = raw.repeat_mode;
        record.bucketId = raw.bucket_id;
        record.coverImageAttachmentId = raw.cover_image_attachment_id;
        record.commentCount = raw.comment_count;
        record.timeEntriesCount = raw.time_entries_count;
        record.created = raw.created;
        record.updated = raw.updated;
        record.deletedAt = raw.deleted_at;
        record.createdById = raw.created_by?.id;
        record.deletedById = raw.deleted_by?.id;
        record.labels = raw.labels ?? null;
        record.assignees = raw.assignees ?? null;
        record.reminders = raw.reminders ?? null;
        record.relatedTasks = raw.related_tasks ?? null;
        record.positions = raw.positions ?? null;
        record.buckets = raw.buckets ?? null;
        record.attachments = raw.attachments ?? null;
        record.comments = raw.comments ?? null;
        record.reactions = raw.reactions ?? null;
        record.subscription = raw.subscription ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TASK,
        value,
        fieldsMapper,
    });
};
