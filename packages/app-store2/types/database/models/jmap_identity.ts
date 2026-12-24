import type Model from '@nozbe/watermelondb/Model';
import type {EmailAddress} from '@/client/mail/types';

export default interface JmapIdentityModelInterface extends Model {
    remoteId: string;
    name: string | undefined;
    email: string;
    replyTo: EmailAddress[] | null | undefined;
    bcc: EmailAddress[] | null | undefined;
    textSignature: string | undefined;
    htmlSignature: string | undefined;
    mayDelete: boolean | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
