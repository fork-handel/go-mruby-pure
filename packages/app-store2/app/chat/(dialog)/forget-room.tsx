import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Forget this room? dialog — scaffold (FluffyChat room functionality).
 * TODO: implement against the Matrix session.
 */
export default function ForgetRoomDialog() {
    return (
        <FormDialog
            heading='Forget this room?'
            confirmLabel='Forget'
            destructive={true}
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/forget-room');
            }}
            onCancel={() => router.back()}
        />
    );
}
