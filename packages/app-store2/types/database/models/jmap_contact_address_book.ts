import type Model from '@nozbe/watermelondb/Model';

export default interface JmapContactAddressBookModelInterface extends Model {
    contactId: string;
    addressBookId: string;
}
