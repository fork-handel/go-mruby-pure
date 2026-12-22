import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type ApplicationModel from '@plaatfm/core/database/models/server/application';

export type RawApplication = Record<string, any>;

const {APPLICATION} = MM_TABLES.SERVER;

export const transformApplicationRecord = ({
    action,
    database,
    value,
}: TransformerArgs<ApplicationModel, RawApplication>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (app: ApplicationModel) => {
        app._raw.id = isCreateAction ? (raw?.id ?? app.id) : record!.id;
        app.applicationId = raw.id ?? raw.application_id ?? '';
        app.displayName = raw.displayName ?? raw.display_name;
        app.appRoles = raw.appRoles ?? raw.app_roles;
        app.rawJson = JSON.stringify(raw);
        app.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: APPLICATION,
        value,
        fieldsMapper,
    });
};
