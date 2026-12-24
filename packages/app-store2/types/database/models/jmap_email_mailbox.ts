import type Model from '@nozbe/watermelondb/Model';

export default interface JmapEmailMailboxModelInterface extends Model {
    emailId: string;
    mailboxId: string;
}
