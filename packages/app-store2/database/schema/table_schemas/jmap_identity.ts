import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {IDENTITY} = MM_TABLES.SERVER;

export default tableSchema({
    name: IDENTITY,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'name', type: 'string', isOptional: true},
        {name: 'email', type: 'string', isIndexed: true},
        {name: 'reply_to', type: 'string', isOptional: true},
        {name: 'bcc', type: 'string', isOptional: true},
        {name: 'text_signature', type: 'string', isOptional: true},
        {name: 'html_signature', type: 'string', isOptional: true},
        {name: 'may_delete', type: 'boolean', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
