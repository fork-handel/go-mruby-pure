import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {SYNC_STATE} = MM_TABLES.SERVER;

export default tableSchema({
    name: SYNC_STATE,
    columns: [
        {name: 'key', type: 'string', isIndexed: true},
        {name: 'value', type: 'string'},
    ],
});
