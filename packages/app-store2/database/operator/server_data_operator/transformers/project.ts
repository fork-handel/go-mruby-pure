import type {Project} from '@/client/tasks/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaProjectModel from '@/database/models/project';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawProject = Project & {remote_id?: number};

const {PROJECT} = MM_TABLES.SERVER;

export const transformProjectRecord = ({action, database, value}: TransformerArgs<VikunjaProjectModel, RawProject>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaProjectModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? raw.id!;
        record.title = raw.title ?? '';
        record.identifier = raw.identifier;
        record.description = raw.description;
        record.hexColor = raw.hex_color;
        record.backgroundBlurHash = raw.background_blur_hash;
        record.backgroundInformation = raw.background_information ?? null;
        record.isArchived = raw.is_archived;
        record.isFavorite = raw.is_favorite;
        record.isShared = raw.is_shared;
        record.maxPermission = raw.max_permission ?? undefined;
        record.ownerId = raw.owner?.id;
        record.parentProjectId = raw.parent_project_id ?? undefined;
        record.position = raw.position;
        record.created = raw.created;
        record.updated = raw.updated;
        record.deletedAt = raw.deleted_at;
        record.deletedById = raw.deleted_by?.id;
        record.subscription = raw.subscription ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: PROJECT,
        value,
        fieldsMapper,
    });
};
