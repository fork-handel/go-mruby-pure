import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Productivity report — scaffold (Planify: Dialogs/ProductivityReport).
 * TODO: implement against Vikunja queries/commands.
 */
export default function ProductivityReportDialog() {
    return (
        <FormDialog
            heading='Productivity report'
            confirmLabel='OK'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/productivity-report');
            }}
            onCancel={() => router.back()}
        />
    );
}
