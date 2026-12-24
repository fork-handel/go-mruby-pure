import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Leave this room? dialog — scaffold (FluffyChat room functionality).
 * TODO: implement against the Matrix session.
 */
export default function LeaveRoomDialog() {
    return (
        <FormDialog
            heading='Leave this room?'
            confirmLabel='Leave'
            destructive={true}
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/leave-room');
            }}
            onCancel={() => router.back()}
        />
    );
}
