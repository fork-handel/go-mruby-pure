import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Project — scaffold (Planify: Dialogs/ProjectPicker).
 * TODO: implement against Vikunja queries/commands.
 */
export default function ProjectPickerDialog() {
    return (
        <FormDialog
            heading='Project'
            confirmLabel='Done'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/project-picker');
            }}
            onCancel={() => router.back()}
        />
    );
}
