import Model, {type Associations} from '@nozbe/watermelondb/Model';
import type {Relation} from '@nozbe/watermelondb';
import type {Query} from '@nozbe/watermelondb';
import {children, field, immutableRelation, json, text} from '@nozbe/watermelondb/decorators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';

import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type ResourceModelInterface from '@plaatfm/core/types/database/models/server/resource';
import type ResourceTagModel from '@plaatfm/core/types/database/models/server/resource_tag';
import type ShareModel from '@plaatfm/core/types/database/models/server/share';

const {DRIVE, RESOURCE, RESOURCE_TAG, SHARE} = MM_TABLES.SERVER;

export default class ResourceModel extends Model implements ResourceModelInterface {
    static table = RESOURCE;

    static associations: Associations = {
        [DRIVE]: {type: 'belongs_to', key: 'drive_id'},
        [SHARE]: {type: 'has_many', foreignKey: 'resource_id'},
        [RESOURCE_TAG]: {type: 'has_many', foreignKey: 'resource_id'},
    };

    @text('remote_id') remoteId!: string;
    @text('drive_id') driveId!: string;
    @text('parent_remote_id') parentRemoteId!: string | undefined;
    @text('parent_path') parentPath!: string | undefined;
    @json('parent_reference', safeParseJSON) parentReference!: Record<string, unknown> | undefined;
    @text('path') path!: string;
    @text('name') name!: string | undefined;
    @text('description') description!: string | undefined;
    @text('etag') etag!: string | undefined;
    @text('ctag') ctag!: string | undefined;
    @field('size') size!: number | undefined;
    @text('web_dav_url') webDavUrl!: string | undefined;
    @text('web_url') webUrl!: string | undefined;
    @text('download_url') downloadUrl!: string | undefined;
    @text('content') content!: string | undefined;
    @text('mime_type') mimeType!: string | undefined;
    @field('is_folder') isFolder!: boolean;
    @field('created_date_time') createdDateTime!: number | undefined;
    @field('last_modified_date_time') lastModifiedDateTime!: number | undefined;
    @json('created_by', safeParseJSON) createdBy!: Record<string, unknown> | undefined;
    @json('last_modified_by', safeParseJSON) lastModifiedBy!: Record<string, unknown> | undefined;
    @text('deleted_state') deletedState!: string | undefined;
    @json('deleted', safeParseJSON) deleted!: Record<string, unknown> | undefined;
    @field('hidden') hidden!: boolean | undefined;
    @field('me_following') meFollowing!: boolean | undefined;
    @json('tags', safeParseJSON) tags!: string[] | undefined;
    @json('share_types', safeParseJSON) shareTypes!: string[] | undefined;
    @json('permissions_actions', safeParseJSON) permissionsActions!: string[] | undefined;
    @json('remote_item', safeParseJSON) remoteItem!: Record<string, unknown> | undefined;
    @json('file', safeParseJSON) file!: Record<string, unknown> | undefined;
    @json('folder', safeParseJSON) folder!: Record<string, unknown> | undefined;
    @json('image', safeParseJSON) image!: Record<string, unknown> | undefined;
    @json('photo', safeParseJSON) photo!: Record<string, unknown> | undefined;
    @json('audio', safeParseJSON) audio!: Record<string, unknown> | undefined;
    @json('video', safeParseJSON) video!: Record<string, unknown> | undefined;
    @json('location', safeParseJSON) location!: Record<string, unknown> | undefined;
    @json('root', safeParseJSON) root!: Record<string, unknown> | undefined;
    @json('special_folder', safeParseJSON) specialFolder!: Record<string, unknown> | undefined;
    @json('lock_info', safeParseJSON) lockInfo!: Record<string, unknown> | undefined;
    @json('motion_photo', safeParseJSON) motionPhoto!: Record<string, unknown> | undefined;
    @json('live_photo', safeParseJSON) livePhoto!: Record<string, unknown> | undefined;
    @field('client_synchronize') clientSynchronize!: boolean | undefined;
    @json('pending_operations', safeParseJSON) pendingOperations!: Record<string, unknown> | undefined;
    @json('file_system_info', safeParseJSON) fileSystemInfo!: Record<string, unknown> | undefined;
    @json('trash', safeParseJSON) trash!: Record<string, unknown> | undefined;
    @json('thumbnails', safeParseJSON) thumbnails!: Record<string, unknown>[] | undefined;
    @json('permissions', safeParseJSON) permissions!: Record<string, unknown>[] | undefined;
    @json('children', safeParseJSON) children!: Record<string, unknown>[] | undefined;
    @field('is_favorite') isFavorite!: boolean | undefined;
    @text('raw_json') rawJson!: string;
    @field('last_fetched_at') lastFetchedAt!: number;

    /** drive : Drive this resource belongs to (when drive_id matches a local Drive id) */
    @immutableRelation(DRIVE, 'drive_id') drive!: Relation<DriveModel>;

    /** shares : Shares for this resource */
    @children(SHARE) shares!: Query<ShareModel>;

    /** resourceTags : Tag associations for this resource */
    @children(RESOURCE_TAG) resourceTags!: Query<ResourceTagModel>;
}
