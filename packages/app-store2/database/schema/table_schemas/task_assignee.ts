import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {TASK_ASSIGNEE} = MM_TABLES.SERVER;

export default tableSchema({
    name: TASK_ASSIGNEE,
    columns: [
        {name: 'task_id', type: 'string', isIndexed: true},
        {name: 'user_id', type: 'string', isIndexed: true},
        {name: 'created', type: 'string', isOptional: true},
    ],
});
