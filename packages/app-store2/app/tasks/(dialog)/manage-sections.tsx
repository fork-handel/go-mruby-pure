import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Manage sections — scaffold (Planify: Dialogs/ManageSectionOrder).
 * TODO: implement against Vikunja queries/commands.
 */
export default function ManageSectionsDialog() {
    return (
        <FormDialog
            heading='Manage sections'
            confirmLabel='Done'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/manage-sections');
            }}
            onCancel={() => router.back()}
        />
    );
}
