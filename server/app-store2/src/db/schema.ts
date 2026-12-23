import { appSchema, tableSchema } from '@nozbe/watermelondb';

/** The user's tasks as the Vikunja view being shown has them: what the list is drawn from, and what a drop changes first. */
export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'tasks',
      columns: [
        { name: 'remote_id', type: 'number', isIndexed: true },
        { name: 'title', type: 'string' },
        { name: 'done', type: 'boolean' },
        { name: 'description', type: 'string' },
        { name: 'due_date', type: 'string' },
        { name: 'priority', type: 'number' },
        { name: 'is_favorite', type: 'boolean' },
        { name: 'repeat_after', type: 'number' },
        { name: 'project_id', type: 'number' },
        { name: 'labels', type: 'string' },
        // The task it is a subtask of, by Vikunja's id.
        { name: 'parent_id', type: 'number', isOptional: true, isIndexed: true },
        // Its place among its siblings in its project's own order; and in the view's order, which is the api's.
        { name: 'position', type: 'number', isIndexed: true },
        { name: 'seq', type: 'number', isIndexed: true },
      ],
    }),
  ],
});
