import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import type {FormErrors} from '@/hooks/form_state';

export type CreateUserValues = {
    username: string;
    displayName: string;
    mail: string;
    password: string;
};

/** The create-user form. The route holds the values, validates on submit and makes the request. */
export default function CreateUserModal({
    values,
    errors,
    canSave,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    values: CreateUserValues;
    errors: FormErrors<CreateUserValues>;
    canSave: boolean;
    saving: boolean;
    error: string;
    onChange: <K extends keyof CreateUserValues>(key: K, value: CreateUserValues[K]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading='Create user'
            confirmLabel='Create'
            canSave={canSave}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    title='User name'
                    testID='username'
                    value={values.username}
                    onChangeText={(v) => onChange('username', v)}
                    autoCapitalize='none'
                    autoFocus
                    error={errors.username}
                />
                <DialogEntry
                    title='First and last name'
                    testID='display name'
                    value={values.displayName}
                    onChangeText={(v) => onChange('displayName', v)}
                    error={errors.displayName}
                />
                <DialogEntry
                    title='Email'
                    testID='email'
                    value={values.mail}
                    onChangeText={(v) => onChange('mail', v)}
                    keyboardType='email-address'
                    autoCapitalize='none'
                    error={errors.mail}
                />
                <DialogEntry
                    secure
                    title='Password'
                    testID='password'
                    value={values.password}
                    onChangeText={(v) => onChange('password', v)}
                    error={errors.password}
                />
            </DialogFields>
        </FormDialog>
    );
}
