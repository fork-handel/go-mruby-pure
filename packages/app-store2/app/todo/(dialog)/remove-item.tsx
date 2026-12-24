import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Remove-item confirmation (scaffold) — the dialog-route form of TodoRow's
 * inline Remove button.
 * Params (implementation): { itemId, text } once todo items have stable ids.
 */
export default function RemoveItemDialog() {
    return (
        <FormDialog
            heading='Remove item?'
            confirmLabel='Remove'
            destructive
            onSubmit={() => {
                throw new Error('Not implemented: todo/(dialog)/remove-item');
            }}
            onCancel={() => router.back()}
        />
    );
}
