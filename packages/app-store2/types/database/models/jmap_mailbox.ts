import type Model from '@nozbe/watermelondb/Model';
import type {MailboxRights} from '@/client/mail/types';

export default interface JmapMailboxModelInterface extends Model {
    remoteId: string;
    name: string;
    parentId: string | undefined;
    role: string | undefined;
    sortOrder: number | undefined;
    totalEmails: number | undefined;
    unreadEmails: number | undefined;
    totalThreads: number | undefined;
    unreadThreads: number | undefined;
    isSubscribed: boolean | undefined;
    shareWith: Record<string, string[]> | null | undefined;
    myRights: MailboxRights | null | undefined;
    metadata: Record<string, unknown> | null | undefined;
    privateMetadata: Record<string, unknown> | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
