import type Model from '@nozbe/watermelondb/Model';
import type {Subscription} from '@/client/tasks/types';

import type {Project} from '@/client/tasks/types';

export default interface VikunjaProjectModelInterface extends Model {
    remoteId: number;
    title: string;
    identifier: string | undefined;
    description: string | undefined;
    hexColor: string | undefined;
    backgroundBlurHash: string | undefined;
    backgroundInformation: unknown | undefined;
    isArchived: boolean | undefined;
    isFavorite: boolean | undefined;
    isShared: boolean | undefined;
    maxPermission: number | undefined;
    ownerId: number | undefined;
    parentProjectId: number | undefined;
    position: number | undefined;
    created: string | undefined;
    updated: string | undefined;
    deletedAt: string | undefined;
    deletedById: number | undefined;
    subscription: Subscription | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
    toProject(): Project;
}
