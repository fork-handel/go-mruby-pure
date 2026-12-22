import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import DialogEntry from '@/components/dialogs/DialogEntry';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';
import type {FormErrors} from '@/hooks/form_state';

export type AppTokenValues = {note: string; expiry: string};
export type CreatedAppToken = {token: string; expiresAt: string};

/** The app-token form, and the one-time screen that shows the token once it is made. */
export default function AppTokenModal({
    values,
    errors,
    created,
    canSave,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    values: AppTokenValues;
    errors: FormErrors<AppTokenValues>;
    created: CreatedAppToken | null;
    canSave: boolean;
    saving: boolean;
    error: string;
    onChange: <K extends keyof AppTokenValues>(key: K, value: AppTokenValues[K]) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    if (created) {
        return (
            <FormDialog
                heading='App token created'
                body='Your app token has been successfully created. This is the only time it will be displayed, so please make sure to copy it now.'
                confirmLabel='Close'
                cancelable={false}
                onSubmit={onCancel}
                onCancel={onCancel}
            >
                <DialogFields onSubmit={onCancel}>
                    <AdwActionRow title='Token' subtitle={created.token} subtitleLines={2} />
                    <AdwActionRow title='Expires on' subtitle={new Date(created.expiresAt).toLocaleDateString()} />
                </DialogFields>
            </FormDialog>
        );
    }

    return (
        <FormDialog
            heading='Create app token'
            confirmLabel='Create'
            canSave={canSave}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <DialogEntry
                    title='Note'
                    value={values.note}
                    onChangeText={(v) => onChange('note', v)}
                    autoFocus
                    error={errors.note}
                />
                <DialogEntry
                    title='Expiration date'
                    value={values.expiry}
                    onChangeText={(v) => onChange('expiry', v)}
                    placeholder='YYYY-MM-DD'
                    error={errors.expiry}
                />
            </DialogFields>
        </FormDialog>
    );
}
