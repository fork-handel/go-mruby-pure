import type {Model} from '@nozbe/watermelondb';

export default interface JmapEmailMailboxModelInterface extends Model {
    emailId: string;
    mailboxId: string;
}
