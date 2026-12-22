// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type GroupModel from '@plaatfm/core/types/database/models/server/group';
import type GroupMembershipModel from '@plaatfm/core/types/database/models/server/group_membership';
import type PreferenceModel from '@plaatfm/core/types/database/models/server/preference';
import type {Query, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The User model represents a user known to the server.
 */
declare class UserModel extends Model {
    /** table (name) : User */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** remote_id : The user's remote id */
    remoteId: string;

    /** display_name : The user's display name */
    displayName: string;

    /** given_name : The user's given name */
    givenName: string | undefined;

    /** surname : The user's surname */
    surname: string | undefined;

    /** mail : The user's email address */
    mail: string | undefined;

    /** on_premises_sam_account_name : The user's on-premises SAM account name */
    onPremisesSamAccountName: string | undefined;

    /** user_type : The user's type */
    userType: string | undefined;

    /** account_enabled : Whether the account is enabled */
    accountEnabled: boolean | undefined;

    /** preferred_language : The user's preferred language */
    preferredLanguage: string | undefined;

    /** app_role_assignments : The user's app role assignments */
    appRoleAssignments: Record<string, unknown>[] | undefined;

    /** roles : The user's roles */
    roles: string | undefined;

    /** drives : Embedded drives payload */
    drives: Record<string, unknown>[] | undefined;

    /** drive : Embedded drive payload */
    drive: Record<string, unknown> | undefined;

    /** identities : The user's identities */
    identities: Record<string, unknown>[] | undefined;

    /** member_of : The groups the user belongs to */
    memberOf: Record<string, unknown>[] | undefined;

    /** password_profile : The password profile */
    passwordProfile: Record<string, unknown> | undefined;

    /** sign_in_activity : The sign-in activity */
    signInActivity: Record<string, unknown> | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;

    /** groupMemberships : All group membership records for this user */
    groupMemberships: Query<GroupMembershipModel>;

    /** ownedDrives : Drives owned by this user */
    ownedDrives: Query<DriveModel>;

    /** preferences : All preferences for this user */
    preferences: Query<PreferenceModel>;

    /** groups : Groups this user belongs to through GroupMembership */
    groups: Query<GroupModel>;
}

export default UserModel;
