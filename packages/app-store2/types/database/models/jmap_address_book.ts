import type Model from '@nozbe/watermelondb/Model';

import type {AddressBookRights} from '@/client/contacts/types';

export default interface JmapAddressBookModelInterface extends Model {
    remoteId: string;
    name: string;
    description: string | undefined;
    sortOrder: number | undefined;
    isDefault: boolean | undefined;
    isSubscribed: boolean | undefined;
    shareWith: Record<string, string[]> | null | undefined;
    myRights: AddressBookRights | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
