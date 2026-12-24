import type {Calendar} from '@/client/calendar/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapCalendarModel from '@/database/models/jmap_calendar';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawCalendar = Calendar & {remote_id?: string};

const {CALENDAR} = MM_TABLES.SERVER;

export const transformCalendarRecord = ({action, database, value}: TransformerArgs<JmapCalendarModel, RawCalendar>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapCalendarModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.name = raw.name ?? '';
        record.description = raw.description ?? undefined;
        record.color = raw.color ?? undefined;
        record.sortOrder = raw.sortOrder ?? undefined;
        record.isSubscribed = raw.isSubscribed ?? undefined;
        record.isVisible = raw.isVisible ?? undefined;
        record.isDefault = raw.isDefault ?? undefined;
        record.includeInAvailability = raw.includeInAvailability ?? undefined;
        record.timeZone = raw.timeZone ?? undefined;
        record.shareWith = raw.shareWith ?? null;
        record.myRights = raw.myRights ?? null;
        record.defaultAlertsWithTime = raw.defaultAlertsWithTime ?? null;
        record.defaultAlertsWithoutTime = raw.defaultAlertsWithoutTime ?? null;
        record.metadata = raw.metadata ?? null;
        record.privateMetadata = raw.privateMetadata ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: CALENDAR,
        value,
        fieldsMapper,
    });
};
