import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {TASK_BUCKET} = MM_TABLES.SERVER;

export default tableSchema({
    name: TASK_BUCKET,
    columns: [
        {name: 'task_id', type: 'string', isIndexed: true},
        {name: 'bucket_id', type: 'string', isIndexed: true},
        {name: 'project_view_id', type: 'string', isIndexed: true},
    ],
});
