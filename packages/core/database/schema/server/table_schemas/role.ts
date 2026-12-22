import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {ROLE} = MM_TABLES.SERVER;

export default tableSchema({
    name: ROLE,
    columns: [
        {name: 'name', type: 'string', isIndexed: true},
        {name: 'permissions', type: 'string'},
    ],
});
