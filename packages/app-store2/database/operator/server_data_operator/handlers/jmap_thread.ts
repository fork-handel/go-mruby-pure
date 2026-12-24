import {MM_TABLES} from '@/constants/database';
import type JmapThreadModel from '@/database/models/jmap_thread';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawThread, transformThreadRecord} from '@/database/operator/server_data_operator/transformers/jmap_thread';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapThreadHandlerMix {
    handleThreads: ({threads, prepareRecordsOnly}: HandleThreadsArgs) => Promise<JmapThreadModel[]>;
}

export type HandleThreadsArgs = {
    threads?: RawThread[];
    prepareRecordsOnly?: boolean;
};

const {THREAD} = MM_TABLES.SERVER;

const JmapThreadHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleThreads = async ({threads, prepareRecordsOnly = true}: HandleThreadsArgs): Promise<JmapThreadModel[]> => {
            if (!threads?.length) {
                console.warn('An empty or undefined "threads" array has been passed to handleThreads');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: threads.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawThread[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformThreadRecord,
                    createOrUpdateRawValues,
                    tableName: THREAD,
                    prepareRecordsOnly,
                },
                'handleThreads',
            ) as Promise<JmapThreadModel[]>;
        };
    };

export default JmapThreadHandler;
