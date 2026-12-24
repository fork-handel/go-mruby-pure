import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {CONTACT} = MM_TABLES.SERVER;

export default tableSchema({
    name: CONTACT,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'uid', type: 'string', isOptional: true, isIndexed: true},
        {name: 'kind', type: 'string', isOptional: true, isIndexed: true},
        {name: 'created', type: 'string', isOptional: true, isIndexed: true},
        {name: 'updated', type: 'string', isOptional: true, isIndexed: true},
        {name: 'name_full', type: 'string', isOptional: true},
        {name: 'prod_id', type: 'string', isOptional: true},
        {name: 'version', type: 'string', isOptional: true},
        {name: 'name', type: 'string', isOptional: true},
        {name: 'nicknames', type: 'string', isOptional: true},
        {name: 'emails', type: 'string', isOptional: true},
        {name: 'phones', type: 'string', isOptional: true},
        {name: 'addresses', type: 'string', isOptional: true},
        {name: 'online_services', type: 'string', isOptional: true},
        {name: 'media', type: 'string', isOptional: true},
        {name: 'notes', type: 'string', isOptional: true},
        {name: 'anniversaries', type: 'string', isOptional: true},
        {name: 'related_to', type: 'string', isOptional: true},
        {name: 'members', type: 'string', isOptional: true},
        {name: 'organizations', type: 'string', isOptional: true},
        {name: 'titles', type: 'string', isOptional: true},
        {name: 'personal_info', type: 'string', isOptional: true},
        {name: 'pronouns', type: 'string', isOptional: true},
        {name: 'preferred_languages', type: 'string', isOptional: true},
        {name: 'scheduling_addresses', type: 'string', isOptional: true},
        {name: 'links', type: 'string', isOptional: true},
        {name: 'keywords', type: 'string', isOptional: true},
        {name: 'address_book_ids', type: 'string', isOptional: true},
        {name: 'components', type: 'string', isOptional: true},
        {name: 'calendars', type: 'string', isOptional: true},
        {name: 'localizations', type: 'string', isOptional: true},
        {name: 'contexts', type: 'string', isOptional: true},
        {name: 'crypto_keys', type: 'string', isOptional: true},
        {name: 'metadata', type: 'string', isOptional: true},
        {name: 'private_metadata', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
