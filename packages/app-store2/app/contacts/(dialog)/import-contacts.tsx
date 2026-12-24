import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Import contacts — scaffold (GNOME Contacts: contacts-import-dialog).
 * TODO: implement against JMAP queries/commands.
 */
export default function ImportContactsDialog() {
    return (
        <FormDialog
            heading='Import contacts'
            confirmLabel='Import'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: contacts/(dialog)/import-contacts');
            }}
            onCancel={() => router.back()}
        />
    );
}
