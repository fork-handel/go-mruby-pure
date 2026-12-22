import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import type {FormErrors} from '@/hooks/form_state';

export type CreateShortcutValues = {url: string; name: string};

/**
 * Port of web-pkg/src/components/CreateShortcutModal.vue: create a `.url` shortcut file pointing
 * at a webpage. Web's resource search dropdown is not ported -- there is no search endpoint on
 * our side. The route holds the values, suggests the name, and validates on submit.
 */
export default function CreateShortcutModal({
    values,
    errors,
    canSave,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    values: CreateShortcutValues;
    errors: FormErrors<CreateShortcutValues>;
    canSave: boolean;
    saving: boolean;
    error: string;
    onChange: <K extends keyof CreateShortcutValues>(key: K, value: CreateShortcutValues[K]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading='New shortcut'
            confirmLabel='Create'
            canSave={canSave}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    title='Webpage or file'
                    testID='URL'
                    value={values.url}
                    onChangeText={(v) => onChange('url', v)}
                    placeholder='example.org'
                    autoCapitalize='none'
                    autoFocus
                    error={errors.url}
                />
                {/* web: v-show="inputUrl || inputFilename" -- always mounted, so clearing the
                    name with a URL present keeps the field editable. */}
                <DialogEntry
                    title='Shortcut name'
                    testID='name'
                    className={values.url || values.name ? undefined : 'hidden'}
                    value={values.name}
                    onChangeText={(v) => onChange('name', v)}
                    error={errors.name}
                />
            </DialogFields>
        </FormDialog>
    );
}
