import type {ProjectView} from '@/client/tasks/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaProjectViewModel from '@/database/models/project_view';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawProjectView = ProjectView & {remote_id?: number};

const {PROJECT_VIEW} = MM_TABLES.SERVER;

export const transformProjectViewRecord = ({
    action,
    database,
    value,
}: TransformerArgs<VikunjaProjectViewModel, RawProjectView>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaProjectViewModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? raw.id!;
        record.projectId = raw.project_id!;
        record.title = raw.title ?? '';
        record.viewKind = raw.view_kind;
        record.position = raw.position;
        record.bucketConfigurationMode = raw.bucket_configuration_mode;
        record.defaultBucketId = raw.default_bucket_id;
        record.doneBucketId = raw.done_bucket_id;
        record.filter = raw.filter ?? null;
        record.bucketConfiguration = raw.bucket_configuration ?? null;
        record.created = raw.created;
        record.updated = raw.updated;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: PROJECT_VIEW,
        value,
        fieldsMapper,
    });
};
