import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';
import {parentPath} from '@plaatfm/core/utils/path';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

export type RawResource = Record<string, any>;

const {RESOURCE} = MM_TABLES.SERVER;

export const transformResourceRecord = ({action, database, value}: TransformerArgs<ResourceModel, RawResource>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (resource: ResourceModel) => {
        resource._raw.id = isCreateAction ? (raw?.id ?? resource.id) : record!.id;
        resource.remoteId = raw.id ?? raw.remote_id ?? '';
        resource.driveId = raw.parentReference?.driveId ?? raw.drive_id ?? raw.driveId ?? '';
        resource.parentRemoteId = raw.parentReference?.id ?? raw.parent_remote_id ?? raw.parentId;
        resource.parentReference = raw.parentReference ?? raw.parent_reference;
        resource.path = raw.parentReference?.path
            ? `${raw.parentReference.path}/${raw.name}`
            : (raw.path ?? raw.name ?? '');
        // WebDAV listings carry the full item path but no parent path; the
        // files list queries by parent path, so derive it (the root has none).
        resource.parentPath =
            raw.parentReference?.path ??
            raw.parent_path ??
            (resource.path && resource.path !== '/' ? parentPath(resource.path) : undefined);
        resource.name = raw.name;
        resource.description = raw.description;
        resource.etag = raw.eTag ?? raw.etag;
        resource.ctag = raw.cTag ?? raw.ctag;
        resource.size = raw.size;
        resource.webDavUrl = raw.webDavUrl ?? raw.web_dav_url;
        resource.webUrl = raw.webUrl ?? raw.web_url;
        resource.downloadUrl = raw['@microsoft.graph.downloadUrl'] ?? raw.download_url;
        resource.content = raw.content;
        resource.mimeType = raw.file?.mimeType ?? raw.mime ?? raw.mime_type;
        resource.isFolder = Boolean(raw.folder) || raw.is_folder === true || raw.type === 'folder';
        resource.createdDateTime = raw.createdDateTime ? Date.parse(raw.createdDateTime) : raw.created_date_time;
        resource.lastModifiedDateTime = raw.lastModifiedDateTime
            ? Date.parse(raw.lastModifiedDateTime)
            : raw.mtime
              ? Date.parse(raw.mtime)
              : raw.last_modified_date_time;
        resource.createdBy = raw.createdBy ?? raw.created_by;
        resource.lastModifiedBy = raw.lastModifiedBy ?? raw.last_modified_by;
        resource.deletedState = raw.deleted?.state ?? raw.deleted_state;
        // A trashed row keeps its original location as its path (for display
        // and restore), but it is no longer listed in that folder: clear the
        // parent path so folder queries (by parent_path) cannot match it.
        // Found via the realtime trash event, whose trash refetch re-added
        // the item to the open folder listing.
        if (resource.deletedState === 'trashed') {
            resource.parentPath = undefined;
        }
        resource.deleted = raw.deleted;
        resource.hidden = raw['@UI.Hidden'] ?? raw.hidden;
        resource.meFollowing = raw['@libre.graph.me.following'] ?? raw.me_following;
        resource.tags = raw['@libre.graph.tags'] ?? raw.tags;
        resource.shareTypes = raw['@libre.graph.shareTypes'] ?? raw.share_types;
        resource.permissionsActions = raw['@libre.graph.permissions.actions.allowedValues'] ?? raw.permissions_actions;
        resource.remoteItem = raw.remoteItem ?? raw.remote_item;
        resource.file = raw.file;
        resource.folder = raw.folder;
        resource.image = raw.image;
        resource.photo = raw.photo;
        resource.audio = raw.audio;
        resource.video = raw.video;
        resource.location = raw.location;
        resource.root = raw.root;
        resource.specialFolder = raw.specialFolder ?? raw.special_folder;
        resource.lockInfo = raw.lockInfo ?? raw.lock_info;
        resource.motionPhoto = raw['@libre.graph.motionPhoto'] ?? raw.motion_photo;
        resource.livePhoto = raw['@libre.graph.livePhoto'] ?? raw.live_photo;
        resource.clientSynchronize = raw['@client.synchronize'] ?? raw.client_synchronize;
        resource.pendingOperations = raw.pendingOperations ?? raw.pending_operations;
        resource.fileSystemInfo = raw.fileSystemInfo ?? raw.file_system_info;
        resource.trash = raw.trash;
        resource.thumbnails = raw.thumbnails;
        resource.permissions = raw.permissions;
        resource.children = raw.children;
        if (raw.favorite !== undefined || raw.is_favorite !== undefined) {
            resource.isFavorite = raw.favorite ?? raw.is_favorite;
        }
        resource.rawJson = JSON.stringify(raw);
        resource.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: RESOURCE,
        value,
        fieldsMapper,
    });
};
