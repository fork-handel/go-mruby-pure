import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Quick find — scaffold (Planify: Dialogs/QuickFind).
 * TODO: implement against Vikunja queries/commands.
 */
export default function QuickFindDialog() {
    return (
        <FormDialog
            heading='Quick find'
            confirmLabel='OK'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/quick-find');
            }}
            onCancel={() => router.back()}
        />
    );
}
