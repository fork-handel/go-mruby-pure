import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Link contacts — scaffold (GNOME Contacts: contacts-link-operation / contacts-link-suggestion-grid).
 * TODO: implement against JMAP queries/commands.
 */
export default function LinkContactsDialog() {
    return (
        <FormDialog
            heading='Link contacts'
            confirmLabel='Link'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: contacts/(dialog)/link-contacts');
            }}
            onCancel={() => router.back()}
        />
    );
}
