import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {PROJECT} = MM_TABLES.SERVER;

export default tableSchema({
    name: PROJECT,
    columns: [
        {name: 'remote_id', type: 'number', isIndexed: true},
        {name: 'title', type: 'string'},
        {name: 'identifier', type: 'string', isOptional: true},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'hex_color', type: 'string', isOptional: true},
        {name: 'background_blur_hash', type: 'string', isOptional: true},
        {name: 'background_information', type: 'string', isOptional: true},
        {name: 'is_archived', type: 'boolean', isOptional: true},
        {name: 'is_favorite', type: 'boolean', isOptional: true},
        {name: 'is_shared', type: 'boolean', isOptional: true},
        {name: 'max_permission', type: 'number', isOptional: true},
        {name: 'owner_id', type: 'number', isOptional: true, isIndexed: true},
        {
            name: 'parent_project_id',
            type: 'number',
            isOptional: true,
            isIndexed: true,
        },
        {name: 'position', type: 'number', isOptional: true},
        {name: 'created', type: 'string', isOptional: true},
        {name: 'updated', type: 'string', isOptional: true},
        {name: 'deleted_at', type: 'string', isOptional: true},
        {
            name: 'deleted_by_id',
            type: 'number',
            isOptional: true,
            isIndexed: true,
        },
        {name: 'subscription', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
