import {MM_TABLES} from '@/constants/database';
import type JmapCalendarEventModel from '@/database/models/jmap_calendar_event';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawCalendarEventObject,
    transformCalendarEventObjectRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_calendar_event';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapCalendarEventHandlerMix {
    handleCalendarEvents: ({events, prepareRecordsOnly}: HandleCalendarEventsArgs) => Promise<JmapCalendarEventModel[]>;
}

export type HandleCalendarEventsArgs = {
    events?: RawCalendarEventObject[];
    prepareRecordsOnly?: boolean;
};

const {CALENDAR_EVENT} = MM_TABLES.SERVER;

const JmapCalendarEventHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleCalendarEvents = async ({
            events,
            prepareRecordsOnly = true,
        }: HandleCalendarEventsArgs): Promise<JmapCalendarEventModel[]> => {
            if (!events?.length) {
                console.warn('An empty or undefined "events" array has been passed to handleCalendarEvents');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: events.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawCalendarEventObject[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformCalendarEventObjectRecord,
                    createOrUpdateRawValues,
                    tableName: CALENDAR_EVENT,
                    prepareRecordsOnly,
                },
                'handleCalendarEvents',
            ) as Promise<JmapCalendarEventModel[]>;
        };
    };

export default JmapCalendarEventHandler;
