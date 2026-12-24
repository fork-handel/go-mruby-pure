import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {THREAD} = MM_TABLES.SERVER;

export default tableSchema({
    name: THREAD,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'email_ids', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
