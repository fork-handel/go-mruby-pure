export const MM_TABLES = {
    SERVER: {
        USER: 'VikunjaUser',
        PROJECT: 'VikunjaProject',
        PROJECT_VIEW: 'VikunjaProjectView',
        LABEL: 'VikunjaLabel',
        BUCKET: 'VikunjaBucket',
        TASK: 'VikunjaTask',
        TASK_LABEL: 'VikunjaTaskLabel',
        TASK_ASSIGNEE: 'VikunjaTaskAssignee',
        TASK_RELATION: 'VikunjaTaskRelation',
        TASK_POSITION: 'VikunjaTaskPosition',
        TASK_BUCKET: 'VikunjaTaskBucket',
        SYNC_STATE: 'MatrixSyncState',
        ADDRESS_BOOK: 'JmapAddressBook',
        CONTACT: 'JmapContact',
        CONTACT_ADDRESS_BOOK: 'JmapContactAddressBook',
        MAILBOX: 'JmapMailbox',
        EMAIL: 'JmapEmail',
        EMAIL_MAILBOX: 'JmapEmailMailbox',
        THREAD: 'JmapThread',
        EMAIL_SUBMISSION: 'JmapEmailSubmission',
        IDENTITY: 'JmapIdentity',
        VACATION_RESPONSE: 'JmapVacationResponse',
        CALENDAR: 'JmapCalendar',
        CALENDAR_EVENT: 'JmapCalendarEvent',
        CALENDAR_EVENT_CALENDAR: 'JmapCalendarEventCalendar',
    },
} as const;

export enum OperationType {
    CREATE = 'CREATE',
    UPDATE = 'UPDATE',
    DELETE = 'DELETE',
}

export const MIGRATION_EVENTS = {
    MIGRATION_ERROR: 'MIGRATION_ERROR',
    MIGRATION_STARTED: 'MIGRATION_STARTED',
    MIGRATION_SUCCESS: 'MIGRATION_SUCCESS',
} as const;

export default {
    MM_TABLES,
    MIGRATION_EVENTS,
};
