import { Database } from '@nozbe/watermelondb';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';

import {
  VikunjaBucketModel,
  VikunjaLabelModel,
  VikunjaProjectModel,
  VikunjaProjectViewModel,
  VikunjaTaskAssigneeModel,
  VikunjaTaskBucketModel,
  MatrixSyncStateModel,
  JmapAddressBookModel,
  JmapContactModel,
  JmapContactAddressBookModel,
  JmapMailboxModel,
  JmapEmailModel,
  JmapEmailMailboxModel,
  JmapThreadModel,
  JmapEmailSubmissionModel,
  JmapIdentityModel,
  JmapVacationResponseModel,
  JmapCalendarModel,
  JmapCalendarEventModel,
  JmapCalendarEventCalendarModel,
  VikunjaTaskLabelModel,
  VikunjaTaskModel,
  VikunjaTaskPositionModel,
  VikunjaTaskRelationModel,
  VikunjaUserModel,
} from '@/database/models';
import { serverSchema } from '@/database/schema';

/** One database per user: the page is on one origin for every user of this browser. */
export function openDatabase(user: string) {
  return new Database({
    adapter: new LokiJSAdapter({
      dbName: `tasks-${user}`,
      schema: serverSchema,
      // The browser's IndexedDB, on the page's own thread: the data is a user's open tasks.
      useWebWorker: false,
      useIncrementalIndexedDB: true,
      onSetUpError: (error) => console.error('tasks database', error),
    }),
    modelClasses: [
      VikunjaUserModel,
      VikunjaProjectModel,
      VikunjaProjectViewModel,
      VikunjaLabelModel,
      VikunjaBucketModel,
      VikunjaTaskModel,
      VikunjaTaskLabelModel,
      VikunjaTaskAssigneeModel,
      VikunjaTaskRelationModel,
      VikunjaTaskPositionModel,
      VikunjaTaskBucketModel,
    MatrixSyncStateModel,
    JmapAddressBookModel,
    JmapContactModel,
    JmapContactAddressBookModel,
    JmapMailboxModel,
    JmapEmailModel,
    JmapEmailMailboxModel,
    JmapThreadModel,
    JmapEmailSubmissionModel,
    JmapIdentityModel,
    JmapVacationResponseModel,
    JmapCalendarModel,
    JmapCalendarEventModel,
    JmapCalendarEventCalendarModel,
    ],
  });
}

export type TasksDatabase = ReturnType<typeof openDatabase>;
export { VikunjaTaskModel };
