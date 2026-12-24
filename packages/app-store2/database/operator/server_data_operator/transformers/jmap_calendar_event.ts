import type {CalendarEventObject} from '@/client/calendar/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapCalendarEventModel from '@/database/models/jmap_calendar_event';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawCalendarEventObject = CalendarEventObject & {
    remote_id?: string;
};

const {CALENDAR_EVENT} = MM_TABLES.SERVER;

export const transformCalendarEventObjectRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapCalendarEventModel, RawCalendarEventObject>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapCalendarEventModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.uid = raw.uid ?? undefined;
        record.title = raw.title ?? undefined;
        record.created = raw.created ?? undefined;
        record.updated = raw.updated ?? undefined;
        record.utcStart = raw.utcStart ?? undefined;
        record.utcEnd = raw.utcEnd ?? undefined;
        record.prodId = raw.prodId ?? undefined;
        record.sequence = raw.sequence ?? undefined;
        record.priority = raw.priority ?? undefined;
        record.isDraft = raw.isDraft ?? undefined;
        record.isOrigin = raw.isOrigin ?? undefined;
        record.useDefaultAlerts = raw.useDefaultAlerts ?? undefined;
        record.showWithoutTime = raw.showWithoutTime ?? undefined;
        record.status = raw.status ?? undefined;
        record.freeBusyStatus = raw.freeBusyStatus ?? undefined;
        record.privacy = raw.privacy ?? undefined;
        record.progress = raw.progress ?? undefined;
        record.percentComplete = raw.percentComplete ?? undefined;
        record.calendarIds = raw.calendarIds ?? null;
        record.alerts = raw.alerts ?? null;
        record.locations = raw.locations ?? null;
        record.virtualLocations = raw.virtualLocations ?? null;
        record.participants = raw.participants ?? null;
        record.recurrenceRule = raw.recurrenceRule ?? null;
        record.recurrenceOverrides = raw.recurrenceOverrides ?? null;
        record.relatedTo = raw.relatedTo ?? null;
        record.links = raw.links ?? null;
        record.keywords = raw.keywords ?? null;
        record.categories = raw.categories ?? null;
        record.metadata = raw.metadata ?? null;
        record.privateMetadata = raw.privateMetadata ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: CALENDAR_EVENT,
        value,
        fieldsMapper,
    });
};
