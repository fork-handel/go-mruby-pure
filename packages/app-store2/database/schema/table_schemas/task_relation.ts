import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {TASK_RELATION} = MM_TABLES.SERVER;

export default tableSchema({
    name: TASK_RELATION,
    columns: [
        {name: 'task_id', type: 'string', isIndexed: true},
        {name: 'other_task_id', type: 'string', isIndexed: true},
        {name: 'relation_kind', type: 'string', isIndexed: true},
        {name: 'created', type: 'string', isOptional: true},
        {
            name: 'created_by_id',
            type: 'number',
            isOptional: true,
            isIndexed: true,
        },
    ],
});
