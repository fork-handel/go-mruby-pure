import { appSchema, type AppSchema } from '@nozbe/watermelondb';

import { VikunjaUserSchema, VikunjaProjectSchema, VikunjaProjectViewSchema, VikunjaLabelSchema, VikunjaBucketSchema, VikunjaTaskSchema, VikunjaTaskLabelSchema, VikunjaTaskAssigneeSchema, VikunjaTaskRelationSchema, VikunjaTaskPositionSchema, VikunjaTaskBucketSchema, MatrixSyncStateSchema, JmapAddressBookSchema, JmapContactSchema, JmapContactAddressBookSchema, JmapMailboxSchema, JmapEmailSchema, JmapEmailMailboxSchema, JmapThreadSchema, JmapEmailSubmissionSchema, JmapIdentitySchema, JmapVacationResponseSchema, JmapCalendarSchema, JmapCalendarEventSchema, JmapCalendarEventCalendarSchema } from './table_schemas';

export const serverSchema: AppSchema = appSchema({
  version: 1,
  tables: [VikunjaUserSchema, VikunjaProjectSchema, VikunjaProjectViewSchema, VikunjaLabelSchema, VikunjaBucketSchema, VikunjaTaskSchema, VikunjaTaskLabelSchema, VikunjaTaskAssigneeSchema, VikunjaTaskRelationSchema, VikunjaTaskPositionSchema, VikunjaTaskBucketSchema, MatrixSyncStateSchema, JmapAddressBookSchema, JmapContactSchema, JmapContactAddressBookSchema, JmapMailboxSchema, JmapEmailSchema, JmapEmailMailboxSchema, JmapThreadSchema, JmapEmailSubmissionSchema, JmapIdentitySchema, JmapVacationResponseSchema, JmapCalendarSchema, JmapCalendarEventSchema, JmapCalendarEventCalendarSchema],
});

export default serverSchema;
