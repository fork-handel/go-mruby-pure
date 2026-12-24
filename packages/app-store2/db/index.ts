import { Database } from '@nozbe/watermelondb';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';

import { schema } from './schema';
import { TaskModel } from './TaskModel';

/** One database per user: the page is on one origin for every user of this browser. */
export function openDatabase(user: string) {
  return new Database({
    adapter: new LokiJSAdapter({
      dbName: `tasks-${user}`,
      schema,
      // The browser's IndexedDB, on the page's own thread: the data is a user's open tasks.
      useWebWorker: false,
      useIncrementalIndexedDB: true,
      onSetUpError: (error) => console.error('tasks database', error),
    }),
    modelClasses: [TaskModel],
  });
}

export type TasksDatabase = ReturnType<typeof openDatabase>;
export { TaskModel };
