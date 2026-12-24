import type {Model} from '@nozbe/watermelondb';

export default interface MatrixSyncStateModelInterface extends Model {
    key: string;
    value: string;
}
