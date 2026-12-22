import Model, {type Associations} from '@nozbe/watermelondb/Model';
import type {Relation} from '@nozbe/watermelondb';
import type {Query} from '@nozbe/watermelondb';
import {children, field, immutableRelation, json, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type DriveModelInterface from '@plaatfm/core/types/database/models/server/drive';
import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type ShareModel from '@plaatfm/core/types/database/models/server/share';
import type UserModel from '@plaatfm/core/types/database/models/server/user';

const {DRIVE, RESOURCE, SHARE, USER} = MM_TABLES.SERVER;

export default class DriveModel extends Model implements DriveModelInterface {
    static table = DRIVE;

    static associations: Associations = {
        [USER]: {type: 'belongs_to', key: 'owner_id'},
        [RESOURCE]: {type: 'has_many', foreignKey: 'drive_id'},
        [SHARE]: {type: 'has_many', foreignKey: 'drive_id'},
    };

    @text('drive_id') driveId!: string;
    @text('name') name!: string;
    @text('description') description!: string | undefined;
    @text('drive_type') driveType!: string;
    @text('drive_alias') driveAlias!: string | undefined;
    @text('web_url') webUrl!: string | undefined;
    @text('etag') etag!: string | undefined;
    @field('created_date_time') createdDateTime!: number | undefined;
    @field('last_modified_date_time') lastModifiedDateTime!: number | undefined;
    @json('created_by', safeParseJSON) createdBy!: Record<string, unknown> | undefined;
    @json('last_modified_by', safeParseJSON) lastModifiedBy!: Record<string, unknown> | undefined;
    @json('owner', safeParseJSON) owner!: Record<string, unknown> | undefined;
    @text('owner_id') ownerId!: string | undefined;
    @text('owner_display_name') ownerDisplayName!: string | undefined;
    @field('quota_total') quotaTotal!: number | undefined;
    @field('quota_used') quotaUsed!: number | undefined;
    @field('quota_remaining') quotaRemaining!: number | undefined;
    @text('quota_state') quotaState!: string | undefined;
    @field('quota_deleted') quotaDeleted!: number | undefined;
    @text('root_id') rootId!: string | undefined;
    @text('root_web_dav_url') rootWebDavUrl!: string | undefined;
    @text('root_deleted_state') rootDeletedState!: string | undefined;
    @json('parent_reference', safeParseJSON) parentReference!: Record<string, unknown> | undefined;
    @json('items', safeParseJSON) items!: Record<string, unknown>[] | undefined;
    @json('special', safeParseJSON) special!: Record<string, unknown>[] | undefined;
    @field('has_trashed_items') hasTrashedItems!: boolean | undefined;
    @text('content_type') contentType!: string | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;

    /** ownerUser : User who owns this drive (when owner_id matches a local User id) */
    @immutableRelation(USER, 'owner_id') ownerUser!: Relation<UserModel>;

    /** resources : Drive items/resources in this drive */
    @children(RESOURCE) resources!: Query<ResourceModel>;

    /** shares : Shares associated with this drive */
    @children(SHARE) shares!: Query<ShareModel>;
}
