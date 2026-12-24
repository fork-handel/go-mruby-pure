import type {Model} from '@nozbe/watermelondb';

export default interface JmapContactAddressBookModelInterface extends Model {
    contactId: string;
    addressBookId: string;
}
