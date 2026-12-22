import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {USER} = MM_TABLES.SERVER;

export default tableSchema({
    name: USER,
    columns: [
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'display_name', type: 'string'},
        {name: 'given_name', type: 'string', isOptional: true},
        {name: 'surname', type: 'string', isOptional: true},
        {name: 'mail', type: 'string', isOptional: true, isIndexed: true},
        {name: 'on_premises_sam_account_name', type: 'string', isOptional: true, isIndexed: true},
        {name: 'user_type', type: 'string', isOptional: true},
        {name: 'account_enabled', type: 'boolean', isOptional: true},
        {name: 'preferred_language', type: 'string', isOptional: true},
        {name: 'app_role_assignments', type: 'string', isOptional: true}, // json AppRoleAssignment[]
        {name: 'roles', type: 'string', isOptional: true}, // space-separated role names
        {name: 'drives', type: 'string', isOptional: true}, // json Drive[]
        {name: 'drive', type: 'string', isOptional: true}, // json Drive
        {name: 'identities', type: 'string', isOptional: true}, // json ObjectIdentity[]
        {name: 'member_of', type: 'string', isOptional: true}, // json Group[]
        {name: 'password_profile', type: 'string', isOptional: true}, // json PasswordProfile
        {name: 'sign_in_activity', type: 'string', isOptional: true}, // json SignInActivity
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
