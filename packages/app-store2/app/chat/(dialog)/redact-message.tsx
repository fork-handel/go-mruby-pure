import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Delete this message? dialog — scaffold (FluffyChat room functionality).
 * TODO: implement against the Matrix session.
 */
export default function RedactMessageDialog() {
    return (
        <FormDialog
            heading='Delete this message?'
            confirmLabel='Delete'
            destructive={true}
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/redact-message');
            }}
            onCancel={() => router.back()}
        />
    );
}
