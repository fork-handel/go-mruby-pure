import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import type {FormErrors} from '@/hooks/form_state';

export type CreateSpaceValues = {name: string; subtitle: string};

/** The new-space form. Validation (`validateSpaceName`) runs in the route, on submit. */
export default function CreateSpaceModal({
    values,
    errors,
    withOptions = false,
    canSave,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    values: CreateSpaceValues;
    errors: FormErrors<CreateSpaceValues>;
    /** Also ask for the options a new, empty space takes. */
    withOptions?: boolean;
    canSave: boolean;
    saving: boolean;
    error: string;
    onChange: <K extends keyof CreateSpaceValues>(key: K, value: CreateSpaceValues[K]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading='New space'
            confirmLabel='Create'
            canSave={canSave}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    title='Space name'
                    testID='Space name'
                    value={values.name}
                    onChangeText={(v) => onChange('name', v)}
                    autoFocus
                    error={errors.name}
                />
                {withOptions ? (
                    <DialogEntry
                        title='Space subtitle'
                        testID='Space subtitle'
                        value={values.subtitle}
                        onChangeText={(v) => onChange('subtitle', v)}
                    />
                ) : null}
            </DialogFields>
        </FormDialog>
    );
}
