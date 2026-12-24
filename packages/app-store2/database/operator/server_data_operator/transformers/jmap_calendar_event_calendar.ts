import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapCalendarEventCalendarModel from '@/database/models/jmap_calendar_event_calendar';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawJmapCalendarEventCalendar = {
    calendar_event_id: string;
    calendar_id: string;
};

const {CALENDAR_EVENT_CALENDAR} = MM_TABLES.SERVER;

export const buildJmapCalendarEventCalendarId = (calendarEventId: string, calendarId: string) =>
    `${calendarEventId}-${calendarId}`;

export const transformJmapCalendarEventCalendarRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapCalendarEventCalendarModel, RawJmapCalendarEventCalendar>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapCalendarEventCalendarModel) => {
        record._raw.id = isCreateAction
            ? buildJmapCalendarEventCalendarId(String(raw.calendar_event_id), String(raw.calendar_id))
            : record!.id;
        record.calendarEventId = raw.calendar_event_id;
        record.calendarId = raw.calendar_id;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: CALENDAR_EVENT_CALENDAR,
        value,
        fieldsMapper,
    });
};
