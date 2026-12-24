import type Model from '@nozbe/watermelondb/Model';

export default interface MatrixSyncStateModelInterface extends Model {
    key: string;
    value: string;
}
