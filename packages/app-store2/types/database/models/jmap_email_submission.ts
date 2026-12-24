import type Model from '@nozbe/watermelondb/Model';
import type {EmailAddress, EmailEnvelope} from '@/client/mail/types';

export default interface JmapEmailSubmissionModelInterface extends Model {
    remoteId: string;
    identityId: string | undefined;
    threadId: string | undefined;
    emailId: string | undefined;
    sendAt: string | undefined;
    undoStatus: string | undefined;
    delivered: boolean | undefined;
    displayed: boolean | undefined;
    envelope: EmailEnvelope | null | undefined;
    mailFrom: EmailAddress | null | undefined;
    rcptTo: EmailAddress[] | null | undefined;
    parameters: Record<string, unknown> | null | undefined;
    deliveryStatus: Record<string, unknown> | null | undefined;
    dsnBlobIds: string[] | null | undefined;
    mdnBlobIds: string[] | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
