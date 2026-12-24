import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Programme-details dialog (scaffold) — timeline currently has no selection
 * interaction; this route is where a tapped EPG programme's details will live.
 * Params (implementation): { channelId, programmeId }.
 */
export default function ProgramDetailsDialog() {
    return (
        <FormDialog
            heading='Programme details'
            confirmLabel='OK'
            onSubmit={() => {
                throw new Error('Not implemented: timeline/(dialog)/program-details');
            }}
            onCancel={() => router.back()}
        />
    );
}
