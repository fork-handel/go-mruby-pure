import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {LABEL} = MM_TABLES.SERVER;

export default tableSchema({
    name: LABEL,
    columns: [
        {name: 'remote_id', type: 'number', isIndexed: true},
        {name: 'title', type: 'string'},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'hex_color', type: 'string', isOptional: true},
        {
            name: 'created_by_id',
            type: 'number',
            isOptional: true,
            isIndexed: true,
        },
        {name: 'created', type: 'string', isOptional: true},
        {name: 'updated', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
