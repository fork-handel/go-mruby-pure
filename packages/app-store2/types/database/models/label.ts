import type Model from '@nozbe/watermelondb/Model';

export default interface VikunjaLabelModelInterface extends Model {
    remoteId: number;
    title: string;
    description: string | undefined;
    hexColor: string | undefined;
    createdById: number | undefined;
    created: string | undefined;
    updated: string | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
