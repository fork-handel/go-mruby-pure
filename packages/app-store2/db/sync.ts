import { Q } from '@nozbe/watermelondb';
import { map } from 'rxjs';

import type { Task } from '@/client/tasks/api';
import { MM_TABLES } from '@/constants/database';
import { VikunjaTaskModel } from '@/database/models';
import type { TasksDatabase } from './index';

const table = (db: TasksDatabase) => db.get<VikunjaTaskModel>(MM_TABLES.SERVER.TASK);

function applyTask(record: VikunjaTaskModel, task: Task, index: number) {
  record._raw.id = String(task.id);
  record.remoteId = task.id!;
  record.title = task.title ?? '';
  record.description = task.description;
  record.done = task.done ?? false;
  record.doneAt = task.done_at;
  record.dueDate = task.due_date;
  record.startDate = task.start_date;
  record.endDate = task.end_date;
  record.hexColor = task.hex_color;
  record.identifier = task.identifier;
  record.taskIndex = task.index;
  record.isFavorite = task.is_favorite;
  record.isUnread = task.is_unread;
  record.percentDone = task.percent_done;
  // Tasks fetched outside a view carry no position; keep the fetched order there.
  record.position = task.position ?? index;
  record.priority = task.priority;
  record.projectId = task.project_id!;
  record.repeatAfter = task.repeat_after;
  record.repeatMode = task.repeat_mode;
  record.bucketId = task.bucket_id;
  record.coverImageAttachmentId = task.cover_image_attachment_id;
  record.commentCount = task.comment_count;
  record.timeEntriesCount = task.time_entries_count;
  record.created = task.created;
  record.updated = task.updated;
  record.deletedAt = task.deleted_at;
  record.createdById = task.created_by?.id;
  record.deletedById = task.deleted_by?.id;
  record.labels = task.labels ?? null;
  record.assignees = task.assignees ?? null;
  record.reminders = task.reminders ?? null;
  record.relatedTasks = task.related_tasks ?? null;
  record.positions = task.positions ?? null;
  record.buckets = task.buckets ?? null;
  record.attachments = task.attachments ?? null;
  record.comments = task.comments ?? null;
  record.reactions = task.reactions ?? null;
  record.subscription = task.subscription ?? null;
  record.rawJson = JSON.stringify(task);
  record.lastFetchedAt = Date.now();
}

/** The tasks of the view just read from Vikunja, made the table's rows: those the view no longer has go, the rest are updated or added. */
export async function pull(db: TasksDatabase, tasks: Task[]) {
  const existing = await table(db).query().fetch();
  const byRemote = new Map(existing.map((row) => [row.remoteId, row]));
  const incoming = new Set(tasks.map((task) => task.id));

  await db.write(async () => {
    await db.batch(
      ...tasks.map((task, index) => {
        const row = byRemote.get(task.id!);
        return row
          ? row.prepareUpdate((record) => applyTask(record, task, index))
          : table(db).prepareCreate((record) => applyTask(record, task, index));
      }),
      ...existing.filter((row) => !incoming.has(row.remoteId)).map((row) => row.prepareDestroyPermanently()),
    );
  });
}

/** A drop, before Vikunja has been told: the task under its new parent, and at its new position when it has one. */
export async function relocate(db: TasksDatabase, id: number, parent: number | null, position?: number) {
  const [row] = await table(db).query(Q.where('remote_id', id)).fetch();
  if (!row) return;
  await db.write(async () => {
    await row.update((record) => {
      record.relatedTasks = parent === null ? null : { parenttask: [{ id: parent }] };
      if (position !== undefined) record.position = position;
    });
  });
}

const COLUMNS = [
  'title',
  'done',
  'description',
  'due_date',
  'priority',
  'is_favorite',
  'labels',
  'related_tasks',
  'position',
  'project_id',
  'repeat_after',
  'start_date',
  'end_date',
];

/** The tasks, as they are in the table now and each time one changes; in position order. */
export function observeTasks(db: TasksDatabase, _order: 'position' | 'seq' = 'position') {
  return table(db)
    .query(Q.sortBy('position', Q.asc))
    .observeWithColumns(COLUMNS)
    .pipe(map((rows) => rows.map((row) => row.toTask())));
}
