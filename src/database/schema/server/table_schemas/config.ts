import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {CONFIG} = MM_TABLES.SERVER;

export default tableSchema({
    name: CONFIG,
    columns: [{name: 'value', type: 'string'}],
});
