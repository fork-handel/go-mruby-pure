import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {CALENDAR_EVENT_CALENDAR} = MM_TABLES.SERVER;

export default tableSchema({
    name: CALENDAR_EVENT_CALENDAR,
    columns: [
        {name: 'calendar_event_id', type: 'string', isIndexed: true},
        {name: 'calendar_id', type: 'string', isIndexed: true},
    ],
});
