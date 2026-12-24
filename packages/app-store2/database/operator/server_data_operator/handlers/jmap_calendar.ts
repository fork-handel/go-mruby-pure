import {MM_TABLES} from '@/constants/database';
import type JmapCalendarModel from '@/database/models/jmap_calendar';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawCalendar,
    transformCalendarRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_calendar';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapCalendarHandlerMix {
    handleCalendars: ({calendars, prepareRecordsOnly}: HandleCalendarsArgs) => Promise<JmapCalendarModel[]>;
}

export type HandleCalendarsArgs = {
    calendars?: RawCalendar[];
    prepareRecordsOnly?: boolean;
};

const {CALENDAR} = MM_TABLES.SERVER;

const JmapCalendarHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleCalendars = async ({
            calendars,
            prepareRecordsOnly = true,
        }: HandleCalendarsArgs): Promise<JmapCalendarModel[]> => {
            if (!calendars?.length) {
                console.warn('An empty or undefined "calendars" array has been passed to handleCalendars');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: calendars.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawCalendar[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformCalendarRecord,
                    createOrUpdateRawValues,
                    tableName: CALENDAR,
                    prepareRecordsOnly,
                },
                'handleCalendars',
            ) as Promise<JmapCalendarModel[]>;
        };
    };

export default JmapCalendarHandler;
