import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Delete contact? — scaffold (GNOME Contacts: contacts-delete-operation).
 * TODO: implement against JMAP queries/commands.
 */
export default function DeleteContactDialog() {
    return (
        <FormDialog
            heading='Delete contact?'
            confirmLabel='Delete'
            destructive={true}
            onSubmit={() => {
                throw new Error('Not implemented: contacts/(dialog)/delete-contact');
            }}
            onCancel={() => router.back()}
        />
    );
}
