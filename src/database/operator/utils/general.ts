import {Q, type Model} from '@nozbe/watermelondb';
import type {AssociationInfo, HasManyAssociation} from '@nozbe/watermelondb/Model';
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
    database: any;
    tableName: string;
    condition: Clause;
};

export const getValidRecordsForUpdate = <T extends Model, R extends RawValue>({
    existingRecord,
    newValue,
}: IdenticalRecordArgs<T, R>) => {
    return {
        record: existingRecord,
        raw: newValue,
    };
};

export const getRangeOfValues = ({fieldName, raws}: RangeOfValueArgs): string[] => {
    return raws.reduce<string[]>((oneOfs, current: RawValue) => {
        const value = current[fieldName] as string;
        if (value) {
            oneOfs.push(value);
        }
        return oneOfs;
    }, []);
};

export const getRawRecordPairs = <T extends Model, R extends RawValue>(raws: R[]): Array<RecordPair<T, R>> => {
    return raws.map((raw): RecordPair<T, R> => ({raw, record: undefined}));
};

export const getUniqueRawsBy = <T extends RawValue>({raws, key}: {raws: T[]; key: string}) => {
    return [...new Map(raws.map((item) => [item[key as keyof typeof item], item])).values()];
};

export const retrieveRecords = <T extends Model>({database, tableName, condition}: RetrieveRecordsArgs) => {
    return database.collections.get(tableName).query(condition).fetch() as Promise<T[]>;
};

export function isHasManyAssociation(associated: AssociationInfo) {
    return associated.type === 'has_many' && 'foreignKey' in associated;
}

const recordKey = (record: Model) => `${(record.constructor as typeof Model).table}:${record.id}`;

export const prepareDestroyPermanentlyChildrenAssociatedRecords = async (records: Model[]): Promise<Model[]> => {
    const preparedModels: Model[] = [];
    const visited = new Set<string>();

    const visit = async (currentRecords: Model[]) => {
        const recordsByTable = currentRecords.reduce(
            (acc, record) => {
                const tableName = (record.constructor as typeof Model).table;
                if (!acc[tableName]) {
                    acc[tableName] = [];
                }
                acc[tableName].push(record);
                return acc;
            },
            {} as Record<string, Model[]>,
        );

        for (const groupedRecords of Object.values(recordsByTable)) {
            const associations = (groupedRecords[0].constructor as typeof Model).associations ?? {};
            for (const [associationName, associated] of Object.entries(associations)) {
                if (!isHasManyAssociation(associated)) {
                    continue;
                }
                const child = associated as HasManyAssociation;
                const relatedRecords = await retrieveRecords({
                    database: groupedRecords[0].database,
                    tableName: associationName,
                    condition: Q.where(child.foreignKey, Q.oneOf(groupedRecords.map((r) => r.id))),
                });
                const freshRecords = relatedRecords.filter((record) => {
                    const key = recordKey(record);
                    if (visited.has(key)) {
                        return false;
                    }
                    visited.add(key);
                    return true;
                });
                if (!freshRecords.length) {
                    continue;
                }

                await visit(freshRecords);
                preparedModels.push(...freshRecords.map((record) => record.prepareDestroyPermanently()));
            }
        }
    };

    const initialRecords = records.filter((record) => {
        const key = recordKey(record);
        if (visited.has(key)) {
            return false;
        }
        visited.add(key);
        return true;
    });
    await visit(initialRecords);
    return preparedModels;
};
