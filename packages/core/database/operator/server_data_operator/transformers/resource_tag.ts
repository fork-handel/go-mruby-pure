import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type ResourceTagModel from '@plaatfm/core/database/models/server/resource_tag';

export type RawResourceTag = Record<string, any>;

const {RESOURCE_TAG} = MM_TABLES.SERVER;

export const buildResourceTagId = (resourceId: string, tag: string) => `${resourceId}-${tag}`;

export const transformResourceTagRecord = ({
    action,
    database,
    value,
}: TransformerArgs<ResourceTagModel, RawResourceTag>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (rt: ResourceTagModel) => {
        const resourceId = raw.resource_id ?? raw.resourceId ?? '';
        const tag = raw.tag ?? '';
        rt._raw.id = isCreateAction ? (raw?.id ?? buildResourceTagId(resourceId, tag)) : record!.id;
        rt.resourceId = resourceId;
        rt.tag = tag;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: RESOURCE_TAG,
        value,
        fieldsMapper,
    });
};
