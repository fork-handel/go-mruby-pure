import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Report message dialog — scaffold (FluffyChat room functionality).
 * TODO: implement against the Matrix session.
 */
export default function ReportMessageDialog() {
    return (
        <FormDialog
            heading='Report message'
            confirmLabel='Report'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/report-message');
            }}
            onCancel={() => router.back()}
        />
    );
}
