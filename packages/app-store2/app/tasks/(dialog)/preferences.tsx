import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Preferences — scaffold (Planify: Dialogs/Preferences/PreferencesWindow).
 * TODO: implement against Vikunja queries/commands.
 */
export default function PreferencesDialog() {
    return (
        <FormDialog
            heading='Preferences'
            confirmLabel='OK'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/preferences');
            }}
            onCancel={() => router.back()}
        />
    );
}
