import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {USER} = MM_TABLES.SERVER;

export default tableSchema({
    name: USER,
    columns: [
        {name: 'remote_id', type: 'number', isIndexed: true},
        {name: 'username', type: 'string'},
        {name: 'name', type: 'string', isOptional: true},
        {name: 'email', type: 'string', isOptional: true},
        {name: 'bot_owner_id', type: 'number', isOptional: true},
        {name: 'bot_owner', type: 'string', isOptional: true},
        {name: 'created', type: 'string', isOptional: true},
        {name: 'updated', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
