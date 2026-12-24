import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Manage projects — scaffold (Planify: Dialogs/ManageProjects).
 * TODO: implement against Vikunja queries/commands.
 */
export default function ManageProjectsDialog() {
    return (
        <FormDialog
            heading='Manage projects'
            confirmLabel='Done'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/manage-projects');
            }}
            onCancel={() => router.back()}
        />
    );
}
