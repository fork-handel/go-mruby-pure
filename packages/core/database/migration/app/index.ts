import {addColumns, schemaMigrations} from '@nozbe/watermelondb/Schema/migrations';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {SERVERS} = MM_TABLES.APP;

export default schemaMigrations({
    migrations: [
        {
            toVersion: 2,
            steps: [
                addColumns({
                    table: SERVERS,
                    columns: [{name: 'persistence_flag', type: 'string'}],
                }),
            ],
        },
    ],
});
