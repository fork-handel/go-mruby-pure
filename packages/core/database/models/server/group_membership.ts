import Model, {type Associations} from '@nozbe/watermelondb/Model';
import type {Relation} from '@nozbe/watermelondb';
import {field, immutableRelation, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type GroupModel from '@plaatfm/core/types/database/models/server/group';
import type GroupMembershipModelInterface from '@plaatfm/core/types/database/models/server/group_membership';
import type UserModel from '@plaatfm/core/types/database/models/server/user';

const {GROUP, GROUP_MEMBERSHIP, USER} = MM_TABLES.SERVER;

/**
 * GroupMembership represents the N:N association between groups and users.
 */
export default class GroupMembershipModel extends Model implements GroupMembershipModelInterface {
    static table = GROUP_MEMBERSHIP;

    static associations: Associations = {
        [GROUP]: {type: 'belongs_to', key: 'group_id'},
        [USER]: {type: 'belongs_to', key: 'user_id'},
    };

    /** group_id : Foreign key to Group (remote/local record id) */
    @text('group_id') groupId!: string;

    /** user_id : Foreign key to User (remote/local record id) */
    @text('user_id') userId!: string;

    @text('role') role!: string | undefined;
    @text('raw_json') rawJson!: string | undefined;
    @field('last_fetched_at') lastFetchedAt!: number | undefined;

    @immutableRelation(GROUP, 'group_id') group!: Relation<GroupModel>;
    @immutableRelation(USER, 'user_id') user!: Relation<UserModel>;
}
