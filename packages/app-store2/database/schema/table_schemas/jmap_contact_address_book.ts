import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@/constants/database';

const {CONTACT_ADDRESS_BOOK} = MM_TABLES.SERVER;

export default tableSchema({
    name: CONTACT_ADDRESS_BOOK,
    columns: [
        {name: 'contact_id', type: 'string', isIndexed: true},
        {name: 'address_book_id', type: 'string', isIndexed: true},
    ],
});
