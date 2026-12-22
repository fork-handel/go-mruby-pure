import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {DRIVE} = MM_TABLES.SERVER;

export default tableSchema({
    name: DRIVE,
    columns: [
        // libregraph Drive
        {name: 'drive_id', type: 'string', isIndexed: true},
        {name: 'name', type: 'string'},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'drive_type', type: 'string', isIndexed: true},
        {name: 'drive_alias', type: 'string', isOptional: true, isIndexed: true},
        {name: 'web_url', type: 'string', isOptional: true},
        {name: 'etag', type: 'string', isOptional: true},
        {name: 'created_date_time', type: 'number', isOptional: true},
        {name: 'last_modified_date_time', type: 'number', isOptional: true},
        {name: 'created_by', type: 'string', isOptional: true}, // json IdentitySet
        {name: 'last_modified_by', type: 'string', isOptional: true}, // json IdentitySet
        {name: 'owner', type: 'string', isOptional: true}, // json IdentitySet
        {name: 'owner_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'owner_display_name', type: 'string', isOptional: true},
        {name: 'quota_total', type: 'number', isOptional: true},
        {name: 'quota_used', type: 'number', isOptional: true},
        {name: 'quota_remaining', type: 'number', isOptional: true},
        {name: 'quota_state', type: 'string', isOptional: true},
        {name: 'quota_deleted', type: 'number', isOptional: true},
        {name: 'root_id', type: 'string', isOptional: true},
        {name: 'root_web_dav_url', type: 'string', isOptional: true},
        {name: 'root_deleted_state', type: 'string', isOptional: true},
        {name: 'parent_reference', type: 'string', isOptional: true}, // json ItemReference
        {name: 'items', type: 'string', isOptional: true}, // json DriveItem[]
        {name: 'special', type: 'string', isOptional: true}, // json DriveItem[]
        {name: 'has_trashed_items', type: 'boolean', isOptional: true},
        {name: 'content_type', type: 'string', isOptional: true}, // @libre.graph.contentType
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
