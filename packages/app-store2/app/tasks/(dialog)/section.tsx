import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Section — scaffold (Planify: Dialogs/Section).
 * TODO: implement against Vikunja queries/commands.
 */
export default function SectionDialog() {
    return (
        <FormDialog
            heading='Section'
            confirmLabel='Save'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/section');
            }}
            onCancel={() => router.back()}
        />
    );
}
