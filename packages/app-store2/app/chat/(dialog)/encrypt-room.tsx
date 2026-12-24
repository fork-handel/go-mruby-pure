import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Encrypt-room confirmation (scaffold) — replaces the inline AdwAlertDialog
 * in screens/chat/ConversationScreen.
 * Params (implementation): { roomId }.
 * Submit (implementation): useRoomEncryption(roomId).enable() via the SDK session.
 */
export default function EncryptRoomDialog() {
    return (
        <FormDialog
            heading='Encrypt this room?'
            body='This cannot be undone. The Matrix specification has no way to turn encryption back off.'
            confirmLabel='Encrypt'
            destructive
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/encrypt-room');
            }}
            onCancel={() => router.back()}
        />
    );
}
