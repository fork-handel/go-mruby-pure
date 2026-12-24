import type {Database, Model} from '@nozbe/watermelondb';
import type {Clause} from '@nozbe/watermelondb/QueryDescription';

export type RawValue = Record<string, any>;

export type RecordPair<T extends Model, R extends RawValue> = {
    record?: T;
    raw: R;
};

export type IdenticalRecordArgs<T extends Model, R extends RawValue> = {
    tableName: string;
    newValue: R;
    existingRecord: T;
};

export type RangeOfValueArgs = {
    fieldName: string;
    raws: RawValue[];
};

export type RetrieveRecordsArgs = {
    database: Database;
    tableName: string;
    condition: Clause;
};

export const getValidRecordsForUpdate = <T extends Model, R extends RawValue>({
    existingRecord,
    newValue,
}: IdenticalRecordArgs<T, R>): RecordPair<T, R> => ({
    record: existingRecord,
    raw: newValue,
});

export const getRangeOfValues = ({fieldName, raws}: RangeOfValueArgs): string[] =>
    raws.reduce<string[]>((oneOfs, current) => {
        const value = current[fieldName];
        if (value !== undefined && value !== null && value !== '') {
            oneOfs.push(String(value));
        }
        return oneOfs;
    }, []);

export const getUniqueRawsBy = <T extends RawValue>({raws, key}: {raws: T[]; key: string}): T[] => [
    ...new Map(raws.map((item) => [item[key as keyof typeof item], item])).values(),
];

export const retrieveRecords = <T extends Model>({database, tableName, condition}: RetrieveRecordsArgs) =>
    database.collections.get<T>(tableName).query(condition).fetch();
