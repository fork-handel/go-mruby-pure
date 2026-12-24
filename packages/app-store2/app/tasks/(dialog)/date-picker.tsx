import {router} from 'expo-router';

import FormDialog from '@/components/dialogs/FormDialog';

/**
 * Pick a date — scaffold (Planify: Dialogs/DatePicker).
 * TODO: implement against Vikunja queries/commands.
 */
export default function DatePickerDialog() {
    return (
        <FormDialog
            heading='Pick a date'
            confirmLabel='OK'
            destructive={false}
            onSubmit={() => {
                throw new Error('Not implemented: tasks/(dialog)/date-picker');
            }}
            onCancel={() => router.back()}
        />
    );
}
