import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {TASK_POSITION} = MM_TABLES.SERVER;

export default tableSchema({
    name: TASK_POSITION,
    columns: [
        {name: 'task_id', type: 'string', isIndexed: true},
        {name: 'project_view_id', type: 'string', isIndexed: true},
        {name: 'position', type: 'number'},
    ],
});
