import { Model } from '@nozbe/watermelondb';

import type { Label, Task } from '../tasks/api';

/**
 * A task row. Written without decorators, which would need a Babel plugin that the bundler here does not have: the
 * columns are read from the raw record.
 */
export class TaskModel extends Model {
  static table = 'tasks';

  toTask(): Task {
    const raw = this._raw as unknown as Record<string, any>;
    const parent: number | null = raw.parent_id ?? null;
    return {
      id: raw.remote_id,
      title: raw.title,
      done: raw.done,
      description: raw.description,
      due_date: raw.due_date,
      priority: raw.priority,
      is_favorite: raw.is_favorite,
      repeat_after: raw.repeat_after,
      project_id: raw.project_id,
      position: raw.position,
      labels: JSON.parse(raw.labels || 'null') as Label[] | null,
      related_tasks: parent === null ? null : { parenttask: [{ id: parent }] },
    };
  }
}
