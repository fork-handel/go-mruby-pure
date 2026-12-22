import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {GROUP_MEMBERSHIP} = MM_TABLES.SERVER;

export default tableSchema({
    name: GROUP_MEMBERSHIP,
    columns: [
        {name: 'group_id', type: 'string', isIndexed: true},
        {name: 'user_id', type: 'string', isIndexed: true},
        {name: 'role', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string', isOptional: true},
        {name: 'last_fetched_at', type: 'number', isOptional: true},
    ],
});
