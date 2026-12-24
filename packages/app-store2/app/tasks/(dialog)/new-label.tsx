import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * New-label dialog (scaffold).
 * Fields (implementation): title + hex_color, via useNameForm-style state.
 * Submit (implementation): commands/remote/label.createLabel.
 */
export default function NewLabelDialog() {
    return (
        <FormDialog
            heading='New label'
            confirmLabel='Create'
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/new-label');
            }}
            onCancel={() => router.back()}
        />
    );
}
