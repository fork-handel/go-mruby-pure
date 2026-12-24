import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Share contact — scaffold (GNOME Contacts: contacts-qr-code-dialog).
 * TODO: implement against JMAP queries/commands.
 */
export default function QrCodeDialog() {
    return (
        <FormDialog
            heading='Share contact'
            confirmLabel='Done'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: contacts/(dialog)/qr-code');
            }}
            onCancel={() => router.back()}
        />
    );
}
