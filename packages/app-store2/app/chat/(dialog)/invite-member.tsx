import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Invite member dialog — scaffold (FluffyChat room functionality).
 * TODO: implement against the Matrix session.
 */
export default function InviteMemberDialog() {
    return (
        <FormDialog
            heading='Invite member'
            confirmLabel='Invite'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: chat/(dialog)/invite-member');
            }}
            onCancel={() => router.back()}
        />
    );
}
