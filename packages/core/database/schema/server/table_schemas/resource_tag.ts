import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {RESOURCE_TAG} = MM_TABLES.SERVER;

export default tableSchema({
    name: RESOURCE_TAG,
    columns: [
        {name: 'resource_id', type: 'string', isIndexed: true},
        {name: 'tag', type: 'string', isIndexed: true},
    ],
});
