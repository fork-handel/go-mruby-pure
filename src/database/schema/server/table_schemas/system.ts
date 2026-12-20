import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {SYSTEM} = MM_TABLES.SERVER;

export default tableSchema({
    name: SYSTEM,
    columns: [{name: 'value', type: 'string'}],
});
