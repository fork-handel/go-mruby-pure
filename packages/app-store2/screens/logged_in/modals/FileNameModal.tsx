import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';

/**
 * A dialog with one text entry: name a file, folder, link or space, or give a passphrase. Callers
 * differ only in words; the route holds the value, validates on submit and makes the request.
 */
export default function FileNameModal({
    heading,
    label = 'File name',
    confirmLabel = 'Confirm',
    secure = false,
    placeholder,
    name,
    fieldError,
    canSave,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    heading: string;
    label?: string;
    confirmLabel?: string;
    secure?: boolean;
    placeholder?: string;
    name: string;
    fieldError?: string;
    canSave: boolean;
    saving: boolean;
    error: string;
    onChange: (name: string) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading={heading}
            confirmLabel={confirmLabel}
            canSave={canSave}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    secure={secure}
                    title={label}
                    testID={label}
                    value={name}
                    onChangeText={onChange}
                    placeholder={placeholder}
                    autoFocus
                    error={fieldError}
                />
            </DialogFields>
        </FormDialog>
    );
}
