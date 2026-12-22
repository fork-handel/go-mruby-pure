import {addColumns, createTable, schemaMigrations} from '@nozbe/watermelondb/Schema/migrations';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {PREFERENCE, RESOURCE, ROLE, USER} = MM_TABLES.SERVER;

export default schemaMigrations({
    migrations: [
        {
            toVersion: 2,
            steps: [
                addColumns({
                    table: RESOURCE,
                    columns: [{name: 'is_favorite', type: 'boolean', isOptional: true, isIndexed: true}],
                }),
            ],
        },
        {
            toVersion: 3,
            steps: [
                createTable({
                    name: PREFERENCE,
                    columns: [
                        {name: 'category', type: 'string', isIndexed: true},
                        {name: 'name', type: 'string'},
                        {name: 'user_id', type: 'string', isIndexed: true},
                        {name: 'value', type: 'string'},
                    ],
                }),
            ],
        },
        {
            toVersion: 4,
            steps: [
                createTable({
                    name: ROLE,
                    columns: [
                        {name: 'name', type: 'string', isIndexed: true},
                        {name: 'permissions', type: 'string'},
                    ],
                }),
                addColumns({
                    table: USER,
                    columns: [{name: 'roles', type: 'string', isOptional: true}],
                }),
            ],
        },
    ],
});
