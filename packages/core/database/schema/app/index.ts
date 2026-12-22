import {appSchema, type AppSchema, tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {INFO, GLOBAL, SERVERS} = MM_TABLES.APP;

export const schema: AppSchema = appSchema({
    version: 2,
    tables: [
        tableSchema({
            name: INFO,
            columns: [
                {name: 'build_number', type: 'string'},
                {name: 'created_at', type: 'number'},
                {name: 'version_number', type: 'string'},
            ],
        }),
        tableSchema({
            name: GLOBAL,
            columns: [{name: 'value', type: 'string'}],
        }),
        tableSchema({
            name: SERVERS,
            columns: [
                {name: 'db_path', type: 'string'},
                {name: 'display_name', type: 'string'},
                {name: 'url', type: 'string', isIndexed: true},
                {name: 'last_active_at', type: 'number', isIndexed: true},
                {name: 'identifier', type: 'string', isIndexed: true},
                {name: 'persistence_flag', type: 'string'},
            ],
        }),
    ],
});

export default schema;
