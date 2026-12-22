// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type GroupModel from '@plaatfm/core/types/database/models/server/group';
import type UserModel from '@plaatfm/core/types/database/models/server/user';
import type {Relation, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * GroupMembership represents the N:N association between groups and users.
 */
declare class GroupMembershipModel extends Model {
    /** table (name) : GroupMembership */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** group_id : Foreign key to Group */
    groupId: string;

    /** user_id : Foreign key to User */
    userId: string;

    /** role : The member's role in the group */
    role: string | undefined;

    /** raw_json : The original API payload */
    rawJson: string | undefined;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number | undefined;

    /** group : The related group */
    group: Relation<GroupModel>;

    /** user : The related user */
    user: Relation<UserModel>;
}

export default GroupMembershipModel;
