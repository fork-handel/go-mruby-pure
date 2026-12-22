import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {SHARE} = MM_TABLES.SERVER;

export default tableSchema({
    name: SHARE,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'resource_id', type: 'string', isIndexed: true},
        {name: 'drive_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'roles', type: 'string', isOptional: true},
        {name: 'granted_to_v2', type: 'string', isOptional: true},
        {name: 'granted_to_identities', type: 'string', isOptional: true}, // json IdentitySet[]
        {name: 'link', type: 'string', isOptional: true},
        {name: 'invitation', type: 'string', isOptional: true},
        {name: 'expiration_date_time', type: 'number', isOptional: true},
        {name: 'created_date_time', type: 'number', isOptional: true},
        {name: 'has_password', type: 'boolean', isOptional: true},
        {name: 'libre_graph_permissions_actions', type: 'string', isOptional: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
