// JMAP mail wire types, following Stalwart's models
// (crates/jmap-proto/src/object/{mailbox,email,email_submission,thread,identity,vacation_response}.rs).
// JMAP ids are strings on the wire.

export type JmapId = string;

export interface MailboxRights {
    mayReadItems?: boolean;
    mayAddItems?: boolean;
    mayRemoveItems?: boolean;
    maySetSeen?: boolean;
    maySetKeywords?: boolean;
    mayCreateChild?: boolean;
    mayRename?: boolean;
    mayDelete?: boolean;
    maySubmit?: boolean;
    [key: string]: unknown;
}

export interface Mailbox {
    id: JmapId;
    name: string;
    parentId?: JmapId | null;
    role?: string | null;
    sortOrder?: number | null;
    totalEmails?: number | null;
    unreadEmails?: number | null;
    totalThreads?: number | null;
    unreadThreads?: number | null;
    isSubscribed?: boolean | null;
    shareWith?: Record<string, string[]> | null;
    myRights?: MailboxRights | null;
    metadata?: Record<string, unknown> | null;
    privateMetadata?: Record<string, unknown> | null;
    [key: string]: unknown;
}

export interface EmailAddress {
    name?: string | null;
    email: string;
    [key: string]: unknown;
}

export interface EmailPart {
    partId?: string | null;
    blobId?: string | null;
    size?: number | null;
    type?: string | null;
    charset?: string | null;
    disposition?: string | null;
    cid?: string | null;
    language?: string | null;
    location?: string | null;
    subParts?: EmailPart[] | null;
    headers?: Record<string, string[]> | null;
    [key: string]: unknown;
}

export interface EmailBodyValue {
    value: string;
    isEncodingProblem?: boolean;
    isTruncated?: boolean;
    [key: string]: unknown;
}

export interface Email {
    id: JmapId;
    blobId?: string | null;
    threadId?: JmapId | null;
    mailboxIds?: Record<string, boolean> | null;
    keywords?: Record<string, boolean> | null;
    size?: number | null;
    receivedAt?: string | null;
    messageId?: string[] | null;
    inReplyTo?: string[] | null;
    references?: string[] | null;
    sender?: EmailAddress[] | null;
    from?: EmailAddress[] | null;
    to?: EmailAddress[] | null;
    cc?: EmailAddress[] | null;
    bcc?: EmailAddress[] | null;
    replyTo?: EmailAddress[] | null;
    subject?: string | null;
    sentAt?: string | null;
    hasAttachment?: boolean;
    preview?: string | null;
    bodyValues?: Record<string, EmailBodyValue> | null;
    textBody?: EmailPart[] | null;
    htmlBody?: EmailPart[] | null;
    attachments?: EmailPart[] | null;
    headers?: Record<string, string[]> | null;
    metadata?: Record<string, unknown> | null;
    privateMetadata?: Record<string, unknown> | null;
    [key: string]: unknown;
}

export interface Thread {
    id: JmapId;
    emailIds: JmapId[];
    [key: string]: unknown;
}

export interface Identity {
    id: JmapId;
    name?: string | null;
    email: string;
    replyTo?: EmailAddress[] | null;
    bcc?: EmailAddress[] | null;
    textSignature?: string | null;
    htmlSignature?: string | null;
    mayDelete?: boolean;
    [key: string]: unknown;
}

export interface VacationResponse {
    isEnabled?: boolean;
    fromDate?: string | null;
    toDate?: string | null;
    subject?: string | null;
    textBody?: string | null;
    htmlBody?: string | null;
    [key: string]: unknown;
}

export interface EmailEnvelope {
    mailFrom?: EmailAddress | null;
    rcptTo?: EmailAddress[] | null;
    [key: string]: unknown;
}

export interface EmailSubmission {
    id: JmapId;
    identityId?: JmapId | null;
    threadId?: JmapId | null;
    emailId?: JmapId | null;
    envelope?: EmailEnvelope | null;
    mailFrom?: EmailAddress | null;
    rcptTo?: EmailAddress[] | null;
    parameters?: Record<string, unknown> | null;
    sendAt?: string | null;
    undoStatus?: string | null;
    deliveryStatus?: Record<string, unknown> | null;
    smtpReply?: {[key: string]: unknown} | null;
    delivered?: boolean;
    displayed?: boolean;
    dsnBlobIds?: string[] | null;
    mdnBlobIds?: string[] | null;
    [key: string]: unknown;
}
