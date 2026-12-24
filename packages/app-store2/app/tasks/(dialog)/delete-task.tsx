import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Delete-task confirmation (scaffold, root (dialog)/files/delete pattern).
 * Params (implementation): { taskId, title }.
 * Submit (implementation): commands/remote/task.deleteTask, then navigateBack.
 */
export default function DeleteTaskDialog() {
    return (
        <FormDialog
            heading='Delete task?'
            body='The task will be moved to trash.'
            confirmLabel='Delete'
            destructive
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/delete-task');
            }}
            onCancel={() => router.back()}
        />
    );
}
