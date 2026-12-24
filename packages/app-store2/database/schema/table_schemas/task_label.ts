import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {TASK_LABEL} = MM_TABLES.SERVER;

export default tableSchema({
    name: TASK_LABEL,
    columns: [
        {name: 'task_id', type: 'string', isIndexed: true},
        {name: 'label_id', type: 'string', isIndexed: true},
        {name: 'created', type: 'string', isOptional: true},
    ],
});
