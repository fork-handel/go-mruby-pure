import type {VacationResponse} from '@/client/mail/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapVacationResponseModel from '@/database/models/jmap_vacation_response';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawVacationResponse = VacationResponse & {remote_id?: string};

const {VACATION_RESPONSE} = MM_TABLES.SERVER;

export const transformVacationResponseRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapVacationResponseModel, RawVacationResponse>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapVacationResponseModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.isEnabled = raw.isEnabled ?? undefined;
        record.fromDate = raw.fromDate ?? undefined;
        record.toDate = raw.toDate ?? undefined;
        record.subject = raw.subject ?? undefined;
        record.textBody = raw.textBody ?? undefined;
        record.htmlBody = raw.htmlBody ?? undefined;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: VACATION_RESPONSE,
        value,
        fieldsMapper,
    });
};
