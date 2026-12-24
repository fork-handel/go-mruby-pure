import {MM_TABLES} from '@/constants/database';
import type JmapCalendarEventCalendarModel from '@/database/models/jmap_calendar_event_calendar';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildJmapCalendarEventCalendarId,
    type RawJmapCalendarEventCalendar,
    transformJmapCalendarEventCalendarRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_calendar_event_calendar';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapCalendarEventCalendarHandlerMix {
    handleCalendarEventCalendars: ({
        items,
        prepareRecordsOnly,
    }: HandleCalendarEventCalendarsArgs) => Promise<JmapCalendarEventCalendarModel[]>;
}

export type HandleCalendarEventCalendarsArgs = {
    items?: RawJmapCalendarEventCalendar[];
    prepareRecordsOnly?: boolean;
};

const {CALENDAR_EVENT_CALENDAR} = MM_TABLES.SERVER;

const JmapCalendarEventCalendarHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleCalendarEventCalendars = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleCalendarEventCalendarsArgs): Promise<JmapCalendarEventCalendarModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleCalendarEventCalendars');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildJmapCalendarEventCalendarId(String(item.calendar_event_id), String(item.calendar_id)),
                })),
                key: 'id',
            }) as unknown as RawJmapCalendarEventCalendar[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformJmapCalendarEventCalendarRecord,
                    createOrUpdateRawValues,
                    tableName: CALENDAR_EVENT_CALENDAR,
                    prepareRecordsOnly,
                },
                'handleCalendarEventCalendars',
            ) as Promise<JmapCalendarEventCalendarModel[]>;
        };
    };

export default JmapCalendarEventCalendarHandler;
