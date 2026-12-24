import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type JmapEmailMailboxModelInterface from '@/types/database/models/jmap_email_mailbox';

const {EMAIL_MAILBOX, EMAIL, MAILBOX} = MM_TABLES.SERVER;

/**
 * A JmapEmailMailbox row ('JmapEmailMailbox'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapEmailMailboxModel extends Model implements JmapEmailMailboxModelInterface {
    static table = EMAIL_MAILBOX;

    static associations: Associations = {
        [EMAIL]: {type: 'belongs_to', key: 'email_id'},
        [MAILBOX]: {type: 'belongs_to', key: 'mailbox_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get emailId(): string {
        return this.raw.email_id as string;
    }
    set emailId(value: string) {
        this._setRaw('email_id', value as never);
    }
    get mailboxId(): string {
        return this.raw.mailbox_id as string;
    }
    set mailboxId(value: string) {
        this._setRaw('mailbox_id', value as never);
    }
}
