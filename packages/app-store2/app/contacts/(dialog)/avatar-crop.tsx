import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Crop photo — scaffold (GNOME Contacts: contacts-crop-dialog / cc-crop-area).
 * TODO: implement against JMAP queries/commands.
 */
export default function AvatarCropDialog() {
    return (
        <FormDialog
            heading='Crop photo'
            confirmLabel='Use photo'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: contacts/(dialog)/avatar-crop');
            }}
            onCancel={() => router.back()}
        />
    );
}
