import type Model from "@nozbe/watermelondb/Model";

import { OperationType } from "@/constants/database";
import type { TransformerArgs } from "@/database/operator/base_data_operator";

type PrepareBaseRecordArgs<T extends Model, R extends Record<string, any>> =
  & TransformerArgs<T, R>
  & {
    fieldsMapper: (record: T) => void;
  };

export const prepareBaseRecord = async <
  T extends Model,
  R extends Record<string, any>,
>({
  action,
  database,
  tableName,
  value,
  fieldsMapper,
}: PrepareBaseRecordArgs<T, R>) => {
  if (action === OperationType.UPDATE) {
    const record = value.record!;
    return record.prepareUpdate(() => fieldsMapper(record));
  }

  return database.collections.get<T>(tableName!).prepareCreate((record) =>
    fieldsMapper(record)
  );
};
