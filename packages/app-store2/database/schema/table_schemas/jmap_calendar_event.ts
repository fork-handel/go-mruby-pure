import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {CALENDAR_EVENT} = MM_TABLES.SERVER;

export default tableSchema({
    name: CALENDAR_EVENT,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'uid', type: 'string', isOptional: true, isIndexed: true},
        {name: 'title', type: 'string', isOptional: true},
        {name: 'created', type: 'string', isOptional: true, isIndexed: true},
        {name: 'updated', type: 'string', isOptional: true, isIndexed: true},
        {name: 'utc_start', type: 'string', isOptional: true},
        {name: 'utc_end', type: 'string', isOptional: true},
        {name: 'prod_id', type: 'string', isOptional: true},
        {name: 'sequence', type: 'number', isOptional: true},
        {name: 'priority', type: 'number', isOptional: true},
        {name: 'is_draft', type: 'boolean', isOptional: true},
        {name: 'is_origin', type: 'boolean', isOptional: true},
        {name: 'use_default_alerts', type: 'boolean', isOptional: true},
        {name: 'show_without_time', type: 'boolean', isOptional: true},
        {name: 'status', type: 'string', isOptional: true},
        {name: 'free_busy_status', type: 'string', isOptional: true},
        {name: 'privacy', type: 'string', isOptional: true},
        {name: 'progress', type: 'string', isOptional: true},
        {name: 'percent_complete', type: 'number', isOptional: true},
        {name: 'calendar_ids', type: 'string', isOptional: true},
        {name: 'alerts', type: 'string', isOptional: true},
        {name: 'locations', type: 'string', isOptional: true},
        {name: 'virtual_locations', type: 'string', isOptional: true},
        {name: 'participants', type: 'string', isOptional: true},
        {name: 'recurrence_rule', type: 'string', isOptional: true},
        {name: 'recurrence_overrides', type: 'string', isOptional: true},
        {name: 'related_to', type: 'string', isOptional: true},
        {name: 'links', type: 'string', isOptional: true},
        {name: 'keywords', type: 'string', isOptional: true},
        {name: 'categories', type: 'string', isOptional: true},
        {name: 'metadata', type: 'string', isOptional: true},
        {name: 'private_metadata', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
