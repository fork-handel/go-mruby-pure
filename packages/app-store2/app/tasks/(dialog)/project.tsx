import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Project — scaffold (Planify: Dialogs/Project).
 * TODO: implement against Vikunja queries/commands.
 */
export default function ProjectDialog() {
    return (
        <FormDialog
            heading='Project'
            confirmLabel='Save'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/project');
            }}
            onCancel={() => router.back()}
        />
    );
}
