import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {ADDRESS_BOOK} = MM_TABLES.SERVER;

export default tableSchema({
    name: ADDRESS_BOOK,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'name', type: 'string'},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'sort_order', type: 'number', isOptional: true},
        {name: 'is_default', type: 'boolean', isOptional: true},
        {name: 'is_subscribed', type: 'boolean', isOptional: true},
        {name: 'share_with', type: 'string', isOptional: true},
        {name: 'my_rights', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
