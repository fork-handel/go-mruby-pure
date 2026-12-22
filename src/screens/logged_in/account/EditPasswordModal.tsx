import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import type {FormErrors} from '@/hooks/form_state';

export type EditPasswordValues = {
    current: string;
    next: string;
    repeated: string;
};

/** Port of web-runtime/src/components/EditPasswordModal.vue. The route holds the values and the request. */
export default function EditPasswordModal({
    values,
    errors,
    canSave,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    values: EditPasswordValues;
    errors: FormErrors<EditPasswordValues>;
    canSave: boolean;
    saving: boolean;
    error: string;
    onChange: <K extends keyof EditPasswordValues>(key: K, value: EditPasswordValues[K]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading='Change password'
            confirmLabel='Change Password'
            canSave={canSave}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    secure
                    title='Current password'
                    testID='current password'
                    value={values.current}
                    onChangeText={(v) => onChange('current', v)}
                    autoFocus
                    error={errors.current}
                />
                <DialogEntry
                    secure
                    title='New password'
                    testID='new password'
                    value={values.next}
                    onChangeText={(v) => onChange('next', v)}
                    error={errors.next}
                />
                <DialogEntry
                    secure
                    title='Repeat new password'
                    testID='new password repeat'
                    value={values.repeated}
                    onChangeText={(v) => onChange('repeated', v)}
                    error={errors.repeated}
                />
            </DialogFields>
        </FormDialog>
    );
}
