import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * New contact — scaffold (GNOME Contacts: contacts-contact-editor (new)).
 * TODO: implement against JMAP queries/commands.
 */
export default function NewContactDialog() {
    return (
        <FormDialog
            heading='New contact'
            confirmLabel='Create'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: contacts/(dialog)/new-contact');
            }}
            onCancel={() => router.back()}
        />
    );
}
