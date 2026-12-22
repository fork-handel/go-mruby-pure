import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {GROUP} = MM_TABLES.SERVER;

export default tableSchema({
    name: GROUP,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'display_name', type: 'string', isOptional: true},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'group_types', type: 'string', isOptional: true}, // json string[]
        {name: 'members', type: 'string', isOptional: true}, // json User[]
        {name: 'members_odata_bind', type: 'string', isOptional: true}, // json string[]
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
