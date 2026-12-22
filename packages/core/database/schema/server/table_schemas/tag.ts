import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {TAG} = MM_TABLES.SERVER;

export default tableSchema({
    name: TAG,
    columns: [
        {name: 'tag', type: 'string', isIndexed: true},
        {name: 'raw_json', type: 'string', isOptional: true},
        {name: 'last_fetched_at', type: 'number', isOptional: true},
    ],
});
