import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {PROJECT_VIEW} = MM_TABLES.SERVER;

export default tableSchema({
    name: PROJECT_VIEW,
    columns: [
        {name: 'remote_id', type: 'number', isIndexed: true},
        {name: 'project_id', type: 'number', isIndexed: true},
        {name: 'title', type: 'string'},
        {name: 'view_kind', type: 'string', isOptional: true},
        {name: 'position', type: 'number', isOptional: true},
        {name: 'bucket_configuration_mode', type: 'string', isOptional: true},
        {name: 'default_bucket_id', type: 'number', isOptional: true},
        {name: 'done_bucket_id', type: 'number', isOptional: true},
        {name: 'filter', type: 'string', isOptional: true},
        {name: 'bucket_configuration', type: 'string', isOptional: true},
        {name: 'created', type: 'string', isOptional: true},
        {name: 'updated', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
