import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {EMAIL} = MM_TABLES.SERVER;

export default tableSchema({
    name: EMAIL,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'thread_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'blob_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'size', type: 'number', isOptional: true},
        {name: 'received_at', type: 'string', isOptional: true, isIndexed: true},
        {name: 'sent_at', type: 'string', isOptional: true},
        {name: 'subject', type: 'string', isOptional: true},
        {name: 'preview', type: 'string', isOptional: true},
        {name: 'has_attachment', type: 'boolean', isOptional: true},
        {name: 'message_id', type: 'string', isOptional: true},
        {name: 'in_reply_to', type: 'string', isOptional: true},
        {name: 'references', type: 'string', isOptional: true},
        {name: 'keywords', type: 'string', isOptional: true},
        {name: 'mailbox_ids', type: 'string', isOptional: true},
        {name: 'sender', type: 'string', isOptional: true},
        {name: 'from', type: 'string', isOptional: true},
        {name: 'to', type: 'string', isOptional: true},
        {name: 'cc', type: 'string', isOptional: true},
        {name: 'bcc', type: 'string', isOptional: true},
        {name: 'reply_to', type: 'string', isOptional: true},
        {name: 'text_body', type: 'string', isOptional: true},
        {name: 'html_body', type: 'string', isOptional: true},
        {name: 'attachments', type: 'string', isOptional: true},
        {name: 'headers', type: 'string', isOptional: true},
        {name: 'body_values', type: 'string', isOptional: true},
        {name: 'metadata', type: 'string', isOptional: true},
        {name: 'private_metadata', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
