import {appSchema, type AppSchema} from '@nozbe/watermelondb';

import {
    ActivitySchema,
    ApplicationSchema,
    ConfigSchema,
    DriveSchema,
    GroupMembershipSchema,
    GroupSchema,
    PreferenceSchema,
    RoleSchema,
    ResourceSchema,
    ResourceTagSchema,
    ShareSchema,
    SystemSchema,
    TagSchema,
    UserSchema,
} from '@plaatfm/core/database/schema/server/table_schemas';

export const serverSchema: AppSchema = appSchema({
    version: 4,
    tables: [
        SystemSchema,
        ConfigSchema,
        UserSchema,
        DriveSchema,
        ResourceSchema,
        ShareSchema,
        TagSchema,
        ResourceTagSchema,
        ActivitySchema,
        GroupSchema,
        GroupMembershipSchema,
        ApplicationSchema,
        PreferenceSchema,
        RoleSchema,
    ],
});

export default serverSchema;
