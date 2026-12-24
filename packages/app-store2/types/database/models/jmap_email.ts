import type Model from '@nozbe/watermelondb/Model';
import type {EmailAddress, EmailBodyValue, EmailPart} from '@/client/mail/types';

export default interface JmapEmailModelInterface extends Model {
    remoteId: string;
    threadId: string | undefined;
    blobId: string | undefined;
    size: number | undefined;
    receivedAt: string | undefined;
    sentAt: string | undefined;
    subject: string | undefined;
    preview: string | undefined;
    hasAttachment: boolean | undefined;
    messageId: string[] | null | undefined;
    inReplyTo: string[] | null | undefined;
    references: string[] | null | undefined;
    keywords: Record<string, boolean> | null | undefined;
    mailboxIds: Record<string, boolean> | null | undefined;
    sender: EmailAddress[] | null | undefined;
    from: EmailAddress[] | null | undefined;
    to: EmailAddress[] | null | undefined;
    cc: EmailAddress[] | null | undefined;
    bcc: EmailAddress[] | null | undefined;
    replyTo: EmailAddress[] | null | undefined;
    textBody: EmailPart[] | null | undefined;
    htmlBody: EmailPart[] | null | undefined;
    attachments: EmailPart[] | null | undefined;
    headers: Record<string, string[]> | null | undefined;
    bodyValues: Record<string, EmailBodyValue> | null | undefined;
    metadata: Record<string, unknown> | null | undefined;
    privateMetadata: Record<string, unknown> | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
