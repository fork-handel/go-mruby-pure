import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {Q, type Query} from '@nozbe/watermelondb';
import {children, field, json, lazy, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type GroupModel from '@plaatfm/core/types/database/models/server/group';
import type GroupMembershipModel from '@plaatfm/core/types/database/models/server/group_membership';
import type PreferenceModel from '@plaatfm/core/types/database/models/server/preference';
import type UserModelInterface from '@plaatfm/core/types/database/models/server/user';

const {DRIVE, GROUP, GROUP_MEMBERSHIP, PREFERENCE, USER} = MM_TABLES.SERVER;

export default class UserModel extends Model implements UserModelInterface {
    static table = USER;

    static associations: Associations = {
        [GROUP_MEMBERSHIP]: {type: 'has_many', foreignKey: 'user_id'},
        [DRIVE]: {type: 'has_many', foreignKey: 'owner_id'},
        [PREFERENCE]: {type: 'has_many', foreignKey: 'user_id'},
    };

    @text('remote_id') remoteId!: string;
    @text('display_name') displayName!: string;
    @text('given_name') givenName!: string | undefined;
    @text('surname') surname!: string | undefined;
    @text('mail') mail!: string | undefined;
    @text('on_premises_sam_account_name') onPremisesSamAccountName!: string | undefined;
    @text('user_type') userType!: string | undefined;
    @field('account_enabled') accountEnabled!: boolean | undefined;
    @text('preferred_language') preferredLanguage!: string | undefined;
    @json('app_role_assignments', safeParseJSON) appRoleAssignments!: Record<string, unknown>[] | undefined;
    @text('roles') roles!: string | undefined;
    @json('drives', safeParseJSON) drives!: Record<string, unknown>[] | undefined;
    @json('drive', safeParseJSON) drive!: Record<string, unknown> | undefined;
    @json('identities', safeParseJSON) identities!: Record<string, unknown>[] | undefined;
    @json('member_of', safeParseJSON) memberOf!: Record<string, unknown>[] | undefined;
    @json('password_profile', safeParseJSON) passwordProfile!: Record<string, unknown> | undefined;
    @json('sign_in_activity', safeParseJSON) signInActivity!: Record<string, unknown> | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;

    /** groupMemberships : All group membership records for this user */
    @children(GROUP_MEMBERSHIP) groupMemberships!: Query<GroupMembershipModel>;

    /** ownedDrives : Drives owned by this user (by owner_id) */
    @children(DRIVE) ownedDrives!: Query<DriveModel>;

    /** preferences : All preferences for this user */
    @children(PREFERENCE) preferences!: Query<PreferenceModel>;

    /** groups : Groups this user belongs to through GroupMembership */
    @lazy groups = this.collections.get<GroupModel>(GROUP).query(Q.on(GROUP_MEMBERSHIP, 'user_id', this.id));
}
