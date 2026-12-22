// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type GroupMembershipModel from '@plaatfm/core/types/database/models/server/group_membership';
import type UserModel from '@plaatfm/core/types/database/models/server/user';
import type {Query, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * A Group is a collection of users.
 */
declare class GroupModel extends Model {
    /** table (name) : Group */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** remote_id : The remote id of the group */
    remoteId: string;

    /** display_name : The display name of the group */
    displayName: string | undefined;

    /** description : A short description of the group */
    description: string | undefined;

    /** group_types : The group types */
    groupTypes: string[] | undefined;

    /** members : The embedded members payload */
    members: Record<string, unknown>[] | undefined;

    /** members_odata_bind : The embedded members OData binding */
    membersOdataBind: string[] | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;

    /** groupMemberships : All membership records for this group */
    groupMemberships: Query<GroupMembershipModel>;

    /** membersList : Users associated to this group through GroupMembership */
    membersList: Query<UserModel>;
}

export default GroupModel;
