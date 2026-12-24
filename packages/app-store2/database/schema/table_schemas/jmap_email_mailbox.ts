import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {EMAIL_MAILBOX} = MM_TABLES.SERVER;

export default tableSchema({
    name: EMAIL_MAILBOX,
    columns: [
        {name: 'email_id', type: 'string', isIndexed: true},
        {name: 'mailbox_id', type: 'string', isIndexed: true},
    ],
});
