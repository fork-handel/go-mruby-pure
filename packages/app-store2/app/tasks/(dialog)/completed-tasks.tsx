import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Completed tasks — scaffold (Planify: Dialogs/CompletedTasks).
 * TODO: implement against Vikunja queries/commands.
 */
export default function CompletedTasksDialog() {
    return (
        <FormDialog
            heading='Completed tasks'
            confirmLabel='Done'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/completed-tasks');
            }}
            onCancel={() => router.back()}
        />
    );
}
