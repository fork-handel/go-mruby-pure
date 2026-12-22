import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {ACTIVITY} = MM_TABLES.SERVER;

export default tableSchema({
    name: ACTIVITY,
    columns: [
        // libregraph Activity: { id, times: ActivityTimes, template: ActivityTemplate }
        {name: 'activity_id', type: 'string', isIndexed: true},
        {name: 'times', type: 'string', isOptional: true}, // json ActivityTimes { recordedTime }
        {name: 'template', type: 'string', isOptional: true}, // json ActivityTemplate { message, variables }
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
