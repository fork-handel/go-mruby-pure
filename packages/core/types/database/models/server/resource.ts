// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type ResourceTagModel from '@plaatfm/core/types/database/models/server/resource_tag';
import type ShareModel from '@plaatfm/core/types/database/models/server/share';
import type {Query, Relation, Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

/**
 * The Resource model stores a file or folder (libregraph DriveItem) inside a drive.
 */
declare class ResourceModel extends Model {
    /** table (name) : Resource */
    static table: string;

    /** associations : Describes every relationship to this table. */
    static associations: Associations;

    /** remote_id : The resource's remote id */
    remoteId: string;

    /** drive_id : The foreign key to the containing drive */
    driveId: string;

    /** parent_remote_id : The parent item's remote id */
    parentRemoteId: string | undefined;

    /** parent_path : The parent folder's path */
    parentPath: string | undefined;

    /** parent_reference : The parent item reference */
    parentReference: Record<string, unknown> | undefined;

    /** path : The resource path */
    path: string;

    /** name : The resource name */
    name: string | undefined;

    /** description : The resource description */
    description: string | undefined;

    /** etag : The resource etag */
    etag: string | undefined;

    /** ctag : The resource ctag */
    ctag: string | undefined;

    /** size : The resource size */
    size: number | undefined;

    /** web_dav_url : The resource WebDAV URL */
    webDavUrl: string | undefined;

    /** web_url : The resource web URL */
    webUrl: string | undefined;

    /** download_url : The resource download URL */
    downloadUrl: string | undefined;

    /** content : The embedded content */
    content: string | undefined;

    /** mime_type : The resource mime type */
    mimeType: string | undefined;

    /** is_folder : Whether the resource is a folder */
    isFolder: boolean;

    /** created_date_time : When the resource was created */
    createdDateTime: number | undefined;

    /** last_modified_date_time : When the resource was last modified */
    lastModifiedDateTime: number | undefined;

    /** created_by : The identity that created the resource */
    createdBy: Record<string, unknown> | undefined;

    /** last_modified_by : The identity that last modified the resource */
    lastModifiedBy: Record<string, unknown> | undefined;

    /** deleted_state : The deleted state */
    deletedState: string | undefined;

    /** deleted : The deleted metadata */
    deleted: Record<string, unknown> | undefined;

    /** hidden : Whether the resource is hidden */
    hidden: boolean | undefined;

    /** me_following : Whether the current user follows the resource */
    meFollowing: boolean | undefined;

    /** tags : The resource tags */
    tags: string[] | undefined;

    /** share_types : The resource share types */
    shareTypes: string[] | undefined;

    /** permissions_actions : The allowed permission actions */
    permissionsActions: string[] | undefined;

    /** remote_item : The remote item reference for shares/mounts */
    remoteItem: Record<string, unknown> | undefined;

    /** file : The file metadata */
    file: Record<string, unknown> | undefined;

    /** folder : The folder metadata */
    folder: Record<string, unknown> | undefined;

    /** image : The image metadata */
    image: Record<string, unknown> | undefined;

    /** photo : The photo metadata */
    photo: Record<string, unknown> | undefined;

    /** audio : The audio metadata */
    audio: Record<string, unknown> | undefined;

    /** video : The video metadata */
    video: Record<string, unknown> | undefined;

    /** location : The location metadata */
    location: Record<string, unknown> | undefined;

    /** root : The root metadata */
    root: Record<string, unknown> | undefined;

    /** special_folder : The special folder metadata */
    specialFolder: Record<string, unknown> | undefined;

    /** lock_info : The lock metadata */
    lockInfo: Record<string, unknown> | undefined;

    /** motion_photo : The motion photo metadata */
    motionPhoto: Record<string, unknown> | undefined;

    /** live_photo : The live photo metadata */
    livePhoto: Record<string, unknown> | undefined;

    /** client_synchronize : Whether the client should synchronize the resource */
    clientSynchronize: boolean | undefined;

    /** pending_operations : Pending operations metadata */
    pendingOperations: Record<string, unknown> | undefined;

    /** file_system_info : File system metadata */
    fileSystemInfo: Record<string, unknown> | undefined;

    /** trash : The trash metadata */
    trash: Record<string, unknown> | undefined;

    /** thumbnails : The thumbnails metadata */
    thumbnails: Record<string, unknown>[] | undefined;

    /** permissions : The permissions array */
    permissions: Record<string, unknown>[] | undefined;

    /** children : Embedded children, when returned */
    children: Record<string, unknown>[] | undefined;

    /** is_favorite : Whether the current user favorited the resource */
    isFavorite: boolean | undefined;

    /** raw_json : The original API payload */
    rawJson: string;

    /** last_fetched_at : When the row was last fetched */
    lastFetchedAt: number;

    /** drive : Drive this resource belongs to */
    drive: Relation<DriveModel>;

    /** shares : Shares for this resource */
    shares: Query<ShareModel>;

    /** resourceTags : Tag associations for this resource */
    resourceTags: Query<ResourceTagModel>;
}

export default ResourceModel;
