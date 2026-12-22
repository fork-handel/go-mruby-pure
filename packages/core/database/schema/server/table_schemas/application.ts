import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {APPLICATION} = MM_TABLES.SERVER;

export default tableSchema({
    name: APPLICATION,
    columns: [
        {name: 'application_id', type: 'string', isIndexed: true},
        {name: 'display_name', type: 'string', isOptional: true},
        {name: 'app_roles', type: 'string', isOptional: true}, // json AppRole[]
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number', isOptional: true},
    ],
});
