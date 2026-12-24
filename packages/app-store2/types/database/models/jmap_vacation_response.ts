import type Model from '@nozbe/watermelondb/Model';

export default interface JmapVacationResponseModelInterface extends Model {
    remoteId: string;
    isEnabled: boolean | undefined;
    fromDate: string | undefined;
    toDate: string | undefined;
    subject: string | undefined;
    textBody: string | undefined;
    htmlBody: string | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
