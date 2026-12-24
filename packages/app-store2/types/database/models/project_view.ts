import type Model from '@nozbe/watermelondb/Model';
import type {ProjectViewBucketConfiguration, TaskCollection} from '@/client/tasks/types';

export default interface VikunjaProjectViewModelInterface extends Model {
    remoteId: number;
    projectId: number;
    title: string;
    viewKind: 'list' | 'gantt' | 'table' | 'kanban' | undefined;
    position: number | undefined;
    bucketConfigurationMode: 'none' | 'manual' | 'filter' | undefined;
    defaultBucketId: number | undefined;
    doneBucketId: number | undefined;
    filter: TaskCollection | null | undefined;
    bucketConfiguration: ProjectViewBucketConfiguration[] | null | undefined;
    created: string | undefined;
    updated: string | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
