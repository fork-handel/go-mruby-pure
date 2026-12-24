import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Labels — scaffold (Planify: Dialogs/LabelPicker).
 * TODO: implement against Vikunja queries/commands.
 */
export default function LabelPickerDialog() {
    return (
        <FormDialog
            heading='Labels'
            confirmLabel='Done'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/label-picker');
            }}
            onCancel={() => router.back()}
        />
    );
}
