import Model, {type Associations} from '@nozbe/watermelondb/Model';
import {Q, type Query} from '@nozbe/watermelondb';
import {children, field, json, lazy, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type GroupModelInterface from '@plaatfm/core/types/database/models/server/group';
import type GroupMembershipModel from '@plaatfm/core/types/database/models/server/group_membership';
import type UserModel from '@plaatfm/core/types/database/models/server/user';

const {GROUP, GROUP_MEMBERSHIP, USER} = MM_TABLES.SERVER;

export default class GroupModel extends Model implements GroupModelInterface {
    static table = GROUP;

    static associations: Associations = {
        [GROUP_MEMBERSHIP]: {type: 'has_many', foreignKey: 'group_id'},
    };

    @text('remote_id') remoteId!: string;
    @text('display_name') displayName!: string | undefined;
    @text('description') description!: string | undefined;
    @json('group_types', safeParseJSON) groupTypes!: string[] | undefined;
    @json('members', safeParseJSON) members!: Record<string, unknown>[] | undefined;
    @json('members_odata_bind', safeParseJSON) membersOdataBind!: string[] | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;

    /** groupMemberships : All membership records for this group */
    @children(GROUP_MEMBERSHIP) groupMemberships!: Query<GroupMembershipModel>;

    /** membersList : Users associated to this group through GroupMembership */
    @lazy membersList = this.collections.get<UserModel>(USER).query(Q.on(GROUP_MEMBERSHIP, 'group_id', this.id));
}
