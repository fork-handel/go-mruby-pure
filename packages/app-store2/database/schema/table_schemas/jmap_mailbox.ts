import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {MAILBOX} = MM_TABLES.SERVER;

export default tableSchema({
    name: MAILBOX,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'name', type: 'string'},
        {name: 'parent_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'role', type: 'string', isOptional: true, isIndexed: true},
        {name: 'sort_order', type: 'number', isOptional: true},
        {name: 'total_emails', type: 'number', isOptional: true},
        {name: 'unread_emails', type: 'number', isOptional: true},
        {name: 'total_threads', type: 'number', isOptional: true},
        {name: 'unread_threads', type: 'number', isOptional: true},
        {name: 'is_subscribed', type: 'boolean', isOptional: true},
        {name: 'share_with', type: 'string', isOptional: true},
        {name: 'my_rights', type: 'string', isOptional: true},
        {name: 'metadata', type: 'string', isOptional: true},
        {name: 'private_metadata', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
