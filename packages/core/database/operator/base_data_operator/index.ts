import {Database, Model, Q} from '@nozbe/watermelondb';
import {DeviceEventEmitter} from 'react-native';

import {Events} from '@plaatfm/core/constants';
import {OperationType} from '@plaatfm/core/constants/database';
import {
    getRangeOfValues,
    getValidRecordsForUpdate,
    retrieveRecords,
    type RawValue,
    type RecordPair,
} from '@plaatfm/core/database/operator/utils/general';
import {isDatabaseCorruptionError} from '@plaatfm/core/utils/database_errors';
import {logWarning} from '@plaatfm/core/utils/log';

export type ProcessRecordsArgs<R extends RawValue> = {
    createOrUpdateRawValues?: R[];
    deleteRawValues?: R[];
    tableName: string;
    fieldName: string;
    buildKeyRecordBy?: (obj: any) => string;
    shouldUpdate?: (existing: Model, newElement: RawValue) => boolean;
};

export type ProcessRecordResults<T extends Model, R extends RawValue> = {
    createRaws: Array<RecordPair<T, R>>;
    updateRaws: Array<RecordPair<T, R>>;
    deleteRaws: T[];
};

export type OperationArgs<T extends Model, R extends RawValue> = {
    tableName: string;
    createRaws?: Array<RecordPair<T, R>>;
    updateRaws?: Array<RecordPair<T, R>>;
    deleteRaws?: T[];
    transformer: (args: TransformerArgs<T, R>) => Promise<T>;
};

export type TransformerArgs<T extends Model, R extends RawValue> = {
    database: Database;
    // Optional, as in mattermost: each transformer supplies its own
    // tableName to prepareBaseRecord, so direct calls (tests) omit it.
    tableName?: string;
    value: RecordPair<T, R>;
    action: OperationType;
};

export type HandleRecordsArgs<T extends Model, R extends RawValue> = {
    buildKeyRecordBy?: (obj: any) => string;
    fieldName: string;
    transformer: (args: TransformerArgs<T, R>) => Promise<T>;
    createOrUpdateRawValues: R[];
    deleteRawValues?: R[];
    tableName: string;
    prepareRecordsOnly?: boolean;
    shouldUpdate?: (existing: Model, newElement: RawValue) => boolean;
};

export default class BaseDataOperator {
    database: Database;

    // Reads existing records before writing them, so two concurrent handler
    // calls for the same new id both decide CREATE and the second batch fails
    // with "Duplicate key". Chain the whole read-prepare-batch section.
    private writeQueue: Promise<unknown> = Promise.resolve();

    constructor(database: Database) {
        this.database = database;
    }

    private enqueue<T>(work: () => Promise<T>): Promise<T> {
        const result = this.writeQueue.then(work, work);
        this.writeQueue = result.catch(() => undefined);
        return result;
    }

    processRecords = async <T extends Model, R extends RawValue>({
        createOrUpdateRawValues = [],
        deleteRawValues = [],
        tableName,
        buildKeyRecordBy,
        fieldName,
        shouldUpdate,
    }: ProcessRecordsArgs<R>): Promise<ProcessRecordResults<T, R>> => {
        const getRecords = async (rawValues: R[]) => {
            const columnValues = getRangeOfValues({fieldName, raws: rawValues});
            if (!columnValues.length && rawValues.length) {
                throw new Error(`Invalid "fieldName" or "tableName" for ${tableName} ${fieldName}`);
            }
            if (!rawValues.length) {
                return [] as T[];
            }
            return retrieveRecords<T>({
                database: this.database,
                tableName,
                condition: Q.where(fieldName, Q.oneOf(columnValues)),
            });
        };

        const createRaws: Array<RecordPair<T, R>> = [];
        const updateRaws: Array<RecordPair<T, R>> = [];
        const deleteRaws = await getRecords(deleteRawValues);
        const createOrUpdateRaws = await getRecords(createOrUpdateRawValues);
        const recordsByKeys = createOrUpdateRaws.reduce((result: Record<string, T>, record) => {
            const key = buildKeyRecordBy?.(record as any) || (record as any)[fieldName];
            result[key] = record;
            return result;
        }, {});

        for (const newElement of createOrUpdateRawValues) {
            const key = buildKeyRecordBy?.(newElement) || (newElement as any)[fieldName];
            const existingRecord = recordsByKeys[key];
            if (existingRecord) {
                if (shouldUpdate && !shouldUpdate(existingRecord, newElement)) {
                    continue;
                }
                updateRaws.push(getValidRecordsForUpdate<T, R>({tableName, existingRecord, newValue: newElement}));
                continue;
            }
            createRaws.push({record: undefined, raw: newElement});
        }

        return {createRaws, updateRaws, deleteRaws};
    };

    prepareRecords = async <T extends Model, R extends RawValue>({
        tableName,
        createRaws,
        deleteRaws,
        updateRaws,
        transformer,
    }: OperationArgs<T, R>): Promise<T[]> => {
        if (!this.database) {
            logWarning('Database not defined in prepareRecords');
            return [];
        }

        let preparedRecords: Array<Promise<T>> = [];

        if (createRaws?.length) {
            preparedRecords = preparedRecords.concat(
                createRaws.map((createRecord) =>
                    transformer({
                        database: this.database,
                        tableName,
                        value: createRecord,
                        action: OperationType.CREATE,
                    }),
                ),
            );
        }

        if (updateRaws?.length) {
            preparedRecords = preparedRecords.concat(
                updateRaws.map((updateRecord) =>
                    transformer({
                        database: this.database,
                        tableName,
                        value: updateRecord,
                        action: OperationType.UPDATE,
                    }),
                ),
            );
        }

        const results = (await Promise.all(preparedRecords)) as T[];

        if (deleteRaws?.length) {
            deleteRaws.forEach((deleteRecord) => {
                results.push(deleteRecord.prepareDestroyPermanently() as T);
            });
        }

        return results;
    };

    async batchRecords(models: Model[], description: string, propagateError = false): Promise<void> {
        try {
            if (models.length > 0) {
                await this.database.write(async (writer) => {
                    await writer.batch(...models);
                }, description);
            }
        } catch (e) {
            logWarning('batchRecords error ', description, e);
            if (isDatabaseCorruptionError(e)) {
                DeviceEventEmitter.emit(Events.DATABASE_CORRUPTION_DETECTED, {
                    database: this.database,
                    error: e,
                    source: description,
                });
            }
            if (propagateError) {
                throw e;
            }
        }
    }

    handleRecords = async <T extends Model, R extends RawValue>(
        {
            buildKeyRecordBy,
            fieldName,
            transformer,
            createOrUpdateRawValues,
            deleteRawValues = [],
            tableName,
            prepareRecordsOnly = true,
            shouldUpdate,
        }: HandleRecordsArgs<T, R>,
        description: string,
    ): Promise<Model[]> =>
        this.enqueue(async () => {
            if (!createOrUpdateRawValues.length && !deleteRawValues.length) {
                logWarning(
                    `An empty "rawValues" array has been passed to the handleRecords method for tableName ${tableName}`,
                );
                return [];
            }

            const {createRaws, deleteRaws, updateRaws} = await this.processRecords<T, R>({
                createOrUpdateRawValues,
                deleteRawValues,
                tableName,
                buildKeyRecordBy,
                fieldName,
                shouldUpdate,
            });
            let models: Model[] = [];
            models = models.concat(deleteRaws);
            if (createRaws.length || updateRaws.length) {
                const prepared = await this.prepareRecords<T, R>({tableName, createRaws, updateRaws, transformer});
                models = models.concat(prepared);
            }

            if (!prepareRecordsOnly && models.length) {
                await this.batchRecords(models, description);
            }

            return models;
        });
}
