import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Close-session confirmation (scaffold) — the RoomsScreen "Close" action
 * (ends the encrypted/unencrypted choice for this launch; sync state in
 * MatrixSyncState is kept unless cleared via commands/local/chat).
 */
export default function SignOutDialog() {
    return (
        <FormDialog
            heading='Close chat?'
            body='This ends the chat session for this launch.'
            confirmLabel='Close'
            destructive
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/sign-out');
            }}
            onCancel={() => router.back()}
        />
    );
}
