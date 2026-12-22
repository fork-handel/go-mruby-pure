import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type DriveModel from '@plaatfm/core/database/models/server/drive';

export type RawDrive = Record<string, any>;

const {DRIVE} = MM_TABLES.SERVER;

export const transformDriveRecord = ({action, database, value}: TransformerArgs<DriveModel, RawDrive>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (drive: DriveModel) => {
        drive._raw.id = isCreateAction ? (raw?.id ?? drive.id) : record!.id;
        drive.driveId = raw.id ?? raw.drive_id ?? '';
        drive.name = raw.name ?? '';
        drive.description = raw.description;
        drive.driveType = raw.driveType ?? raw.drive_type ?? '';
        drive.driveAlias = raw.driveAlias ?? raw.drive_alias;
        drive.webUrl = raw.webUrl ?? raw.web_url;
        drive.etag = raw.eTag ?? raw.etag;
        drive.createdDateTime = raw.createdDateTime ? Date.parse(raw.createdDateTime) : raw.created_date_time;
        drive.lastModifiedDateTime = raw.lastModifiedDateTime
            ? Date.parse(raw.lastModifiedDateTime)
            : raw.last_modified_date_time;
        drive.createdBy = raw.createdBy ?? raw.created_by;
        drive.lastModifiedBy = raw.lastModifiedBy ?? raw.last_modified_by;
        drive.owner = raw.owner;
        drive.ownerId = raw.owner?.user?.id ?? raw.owner_id;
        drive.ownerDisplayName = raw.owner?.user?.displayName ?? raw.owner_display_name;
        drive.quotaTotal = raw.quota?.total ?? raw.quota_total;
        drive.quotaUsed = raw.quota?.used ?? raw.quota_used;
        drive.quotaRemaining = raw.quota?.remaining ?? raw.quota_remaining;
        drive.quotaState = raw.quota?.state ?? raw.quota_state;
        drive.quotaDeleted = raw.quota?.deleted ?? raw.quota_deleted;
        drive.rootId = raw.root?.id ?? raw.root_id;
        drive.rootWebDavUrl = raw.root?.webDavUrl ?? raw.root_web_dav_url;
        drive.rootDeletedState = raw.root?.deleted?.state ?? raw.root_deleted_state;
        drive.parentReference = raw.parentReference ?? raw.parent_reference;
        drive.items = raw.items;
        drive.special = raw.special;
        drive.hasTrashedItems = raw['@libre.graph.hasTrashedItems'] ?? raw.has_trashed_items;
        drive.contentType = raw['@libre.graph.contentType'] ?? raw.content_type;
        drive.rawJson = JSON.stringify(raw);
        drive.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: DRIVE,
        value,
        fieldsMapper,
    });
};
