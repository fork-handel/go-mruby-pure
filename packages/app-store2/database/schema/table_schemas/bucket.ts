import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {BUCKET} = MM_TABLES.SERVER;

export default tableSchema({
    name: BUCKET,
    columns: [
        {name: 'remote_id', type: 'number', isIndexed: true},
        {name: 'project_view_id', type: 'number', isIndexed: true},
        {name: 'title', type: 'string'},
        {name: 'position', type: 'number', isOptional: true},
        {name: 'limit_count', type: 'number', isOptional: true},
        {name: 'count', type: 'number', isOptional: true},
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
