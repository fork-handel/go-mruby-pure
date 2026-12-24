import type Model from '@nozbe/watermelondb/Model';

export default interface VikunjaBucketModelInterface extends Model {
    remoteId: number;
    projectViewId: number;
    title: string;
    position: number | undefined;
    limitCount: number | undefined;
    count: number | undefined;
    createdById: number | undefined;
    created: string | undefined;
    updated: string | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
