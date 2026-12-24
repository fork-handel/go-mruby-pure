import type Model from '@nozbe/watermelondb/Model';

export default interface JmapThreadModelInterface extends Model {
    remoteId: string;
    emailIds: string[] | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
