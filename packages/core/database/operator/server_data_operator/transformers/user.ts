import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type UserModel from '@plaatfm/core/database/models/server/user';

export type RawUser = Record<string, any>;

const {USER} = MM_TABLES.SERVER;

export const transformUserRecord = ({action, database, value}: TransformerArgs<UserModel, RawUser>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (user: UserModel) => {
        user._raw.id = isCreateAction ? (raw?.id ?? user.id) : record!.id;
        user.remoteId = raw.id ?? raw.remote_id ?? '';
        user.displayName = raw.displayName ?? raw.display_name ?? '';
        user.givenName = raw.givenName ?? raw.given_name;
        user.surname = raw.surname;
        user.mail = raw.mail;
        user.onPremisesSamAccountName = raw.onPremisesSamAccountName ?? raw.on_premises_sam_account_name;
        user.userType = raw.userType ?? raw.user_type;
        user.accountEnabled = raw.accountEnabled ?? raw.account_enabled;
        user.preferredLanguage = raw.preferredLanguage ?? raw.preferred_language;
        user.appRoleAssignments = raw.appRoleAssignments ?? raw.app_role_assignments;
        user.drives = raw.drives;
        user.drive = raw.drive;
        user.identities = raw.identities;
        user.memberOf = raw.memberOf ?? raw.member_of;
        user.passwordProfile = raw.passwordProfile ?? raw.password_profile;
        user.signInActivity = raw.signInActivity ?? raw.sign_in_activity;
        user.rawJson = JSON.stringify(raw);
        user.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: USER,
        value,
        fieldsMapper,
    });
};
