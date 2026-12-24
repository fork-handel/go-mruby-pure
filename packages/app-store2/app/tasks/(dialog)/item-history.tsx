import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Task history — scaffold (Planify: Dialogs/ItemChangeHistory).
 * TODO: implement against Vikunja queries/commands.
 */
export default function ItemHistoryDialog() {
    return (
        <FormDialog
            heading='Task history'
            confirmLabel='OK'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/item-history');
            }}
            onCancel={() => router.back()}
        />
    );
}
