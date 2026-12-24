import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {VACATION_RESPONSE} = MM_TABLES.SERVER;

export default tableSchema({
    name: VACATION_RESPONSE,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'is_enabled', type: 'boolean', isOptional: true},
        {name: 'from_date', type: 'string', isOptional: true},
        {name: 'to_date', type: 'string', isOptional: true},
        {name: 'subject', type: 'string', isOptional: true},
        {name: 'text_body', type: 'string', isOptional: true},
        {name: 'html_body', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
