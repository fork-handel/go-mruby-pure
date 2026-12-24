import { Q } from '@nozbe/watermelondb';
import { map } from 'rxjs';

import type { Task } from '../tasks/api';
import type { TasksDatabase } from './index';
import { TaskModel } from './TaskModel';

const table = (db: TasksDatabase) => db.get<TaskModel>('tasks');

const raw = (task: Task, seq: number) => ({
  remote_id: task.id,
  title: task.title,
  done: task.done,
  description: task.description ?? '',
  due_date: task.due_date ?? '',
  priority: task.priority ?? 0,
  is_favorite: task.is_favorite,
  repeat_after: task.repeat_after ?? 0,
  project_id: task.project_id,
  labels: JSON.stringify(task.labels ?? null),
  parent_id: task.related_tasks?.parenttask?.[0]?.id ?? null,
  position: task.position ?? 0,
  seq,
});

/** The tasks of the view just read from Vikunja, made the table's rows: those the view no longer has go, the rest are updated or added. */
export async function pull(db: TasksDatabase, tasks: Task[]) {
  const existing = await table(db).query().fetch();
  const byRemote = new Map(existing.map((row) => [row._getRaw('remote_id') as number, row]));
  const incoming = new Set(tasks.map((task) => task.id));

  await db.write(async () => {
    await db.batch(
      ...tasks.map((task, seq) => {
        const row = byRemote.get(task.id);
        const values = raw(task, seq);
        return row
          ? row.prepareUpdate((record) => Object.entries(values).forEach(([key, value]) => record._setRaw(key, value as never)))
          : table(db).prepareCreate((record) => Object.entries(values).forEach(([key, value]) => record._setRaw(key, value as never)));
      }),
      ...existing.filter((row) => !incoming.has(row._getRaw('remote_id') as number)).map((row) => row.prepareDestroyPermanently()),
    );
  });
}

/** A drop, before Vikunja has been told: the task under its new parent, and at its new position when it has one. */
export async function relocate(db: TasksDatabase, id: number, parent: number | null, position?: number) {
  const [row] = await table(db).query(Q.where('remote_id', id)).fetch();
  if (!row) return;
  await db.write(async () => {
    await row.update((record) => {
      record._setRaw('parent_id', parent);
      if (position !== undefined) record._setRaw('position', position);
    });
  });
}

const COLUMNS = ['title', 'done', 'description', 'due_date', 'priority', 'is_favorite', 'labels', 'parent_id', 'position', 'seq'];

/** The tasks, as they are in the table now and each time one changes; in the order of its project, or of the view. */
export function observeTasks(db: TasksDatabase, order: 'position' | 'seq') {
  return table(db)
    .query(Q.sortBy(order, Q.asc))
    .observeWithColumns(COLUMNS)
    .pipe(map((rows) => rows.map((row) => row.toTask())));
}
