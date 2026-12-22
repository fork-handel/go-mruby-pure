import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type ShareModel from '@plaatfm/core/database/models/server/share';

export type RawShare = Record<string, any>;

const {SHARE} = MM_TABLES.SERVER;

export const transformShareRecord = ({action, database, value}: TransformerArgs<ShareModel, RawShare>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (share: ShareModel) => {
        share._raw.id = isCreateAction ? (raw?.id ?? share.id) : record!.id;
        share.remoteId = raw.id ?? raw.remote_id ?? '';
        share.resourceId = raw.resource_id ?? raw.resourceId ?? '';
        share.driveId = raw.drive_id ?? raw.driveId;
        share.roles = raw.roles;
        share.grantedToV2 = raw.grantedToV2 ?? raw.granted_to_v2;
        share.grantedToIdentities = raw.grantedToIdentities ?? raw.granted_to_identities;
        share.link = raw.link;
        share.invitation = raw.invitation;
        share.expirationDateTime = raw.expirationDateTime
            ? Date.parse(raw.expirationDateTime)
            : raw.expiration_date_time;
        share.createdDateTime = raw.createdDateTime ? Date.parse(raw.createdDateTime) : raw.created_date_time;
        share.hasPassword = raw.hasPassword ?? raw.has_password;
        share.libreGraphPermissionsActions =
            raw['@libre.graph.permissions.actions'] ?? raw.libre_graph_permissions_actions;
        share.rawJson = JSON.stringify(raw);
        share.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: SHARE,
        value,
        fieldsMapper,
    });
};
