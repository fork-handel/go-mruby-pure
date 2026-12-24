import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {CALENDAR} = MM_TABLES.SERVER;

export default tableSchema({
    name: CALENDAR,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'name', type: 'string'},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'color', type: 'string', isOptional: true},
        {name: 'sort_order', type: 'number', isOptional: true},
        {name: 'is_subscribed', type: 'boolean', isOptional: true},
        {name: 'is_visible', type: 'boolean', isOptional: true},
        {name: 'is_default', type: 'boolean', isOptional: true},
        {name: 'include_in_availability', type: 'string', isOptional: true},
        {name: 'time_zone', type: 'string', isOptional: true},
        {name: 'share_with', type: 'string', isOptional: true},
        {name: 'my_rights', type: 'string', isOptional: true},
        {name: 'default_alerts_with_time', type: 'string', isOptional: true},
        {name: 'default_alerts_without_time', type: 'string', isOptional: true},
        {name: 'metadata', type: 'string', isOptional: true},
        {name: 'private_metadata', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
