// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type ShareModel from '@plaatfm/core/types/database/models/server/share';
import type UserModel from '@plaatfm/core/types/database/models/server/user';
import type {Query, Relation, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Drive model stores a libregraph Drive (an OpenCloud space).
 */
declare class DriveModel extends Model {
    /** table (name) : Drive */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** drive_id : The drive's remote id */
    driveId: string;

    /** name : The drive name */
    name: string;

    /** description : The drive description */
    description: string | undefined;

    /** drive_type : The drive type (personal, project, share, mountpoint, public) */
    driveType: string;

    /** drive_alias : The drive routing alias */
    driveAlias: string | undefined;

    /** web_url : The drive web URL */
    webUrl: string | undefined;

    /** etag : The drive etag */
    etag: string | undefined;

    /** created_date_time : When the drive was created */
    createdDateTime: number | undefined;

    /** last_modified_date_time : When the drive was last modified */
    lastModifiedDateTime: number | undefined;

    /** created_by : The identity that created the drive */
    createdBy: Record<string, unknown> | undefined;

    /** last_modified_by : The identity that last modified the drive */
    lastModifiedBy: Record<string, unknown> | undefined;

    /** owner : The drive owner identity */
    owner: Record<string, unknown> | undefined;

    /** owner_id : The drive owner's user id */
    ownerId: string | undefined;

    /** owner_display_name : The drive owner's display name */
    ownerDisplayName: string | undefined;

    /** quota_total : The total quota */
    quotaTotal: number | undefined;

    /** quota_used : The used quota */
    quotaUsed: number | undefined;

    /** quota_remaining : The remaining quota */
    quotaRemaining: number | undefined;

    /** quota_state : The quota state */
    quotaState: string | undefined;

    /** quota_deleted : The deleted quota amount */
    quotaDeleted: number | undefined;

    /** root_id : The root item's id */
    rootId: string | undefined;

    /** root_web_dav_url : The root item's WebDAV URL */
    rootWebDavUrl: string | undefined;

    /** root_deleted_state : The root item's deleted state */
    rootDeletedState: string | undefined;

    /** parent_reference : The drive parent reference */
    parentReference: Record<string, unknown> | undefined;

    /** items : Embedded drive items, when returned */
    items: Record<string, unknown>[] | undefined;

    /** special : Special folders in the drive */
    special: Record<string, unknown>[] | undefined;

    /** has_trashed_items : Whether the drive has trashed items */
    hasTrashedItems: boolean | undefined;

    /** content_type : The libregraph content type */
    contentType: string | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;

    /** ownerUser : User who owns this drive */
    ownerUser: Relation<UserModel>;

    /** resources : Drive items/resources in this drive */
    resources: Query<ResourceModel>;

    /** shares : Shares associated with this drive */
    shares: Query<ShareModel>;
}

export default DriveModel;
