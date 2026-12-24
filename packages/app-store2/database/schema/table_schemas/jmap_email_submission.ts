import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {EMAIL_SUBMISSION} = MM_TABLES.SERVER;

export default tableSchema({
    name: EMAIL_SUBMISSION,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'identity_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'thread_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'email_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'send_at', type: 'string', isOptional: true},
        {name: 'undo_status', type: 'string', isOptional: true},
        {name: 'delivered', type: 'boolean', isOptional: true},
        {name: 'displayed', type: 'boolean', isOptional: true},
        {name: 'envelope', type: 'string', isOptional: true},
        {name: 'mail_from', type: 'string', isOptional: true},
        {name: 'rcpt_to', type: 'string', isOptional: true},
        {name: 'parameters', type: 'string', isOptional: true},
        {name: 'delivery_status', type: 'string', isOptional: true},
        {name: 'dsn_blob_ids', type: 'string', isOptional: true},
        {name: 'mdn_blob_ids', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
