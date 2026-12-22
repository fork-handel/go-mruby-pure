import AdwComboRow from '@plaatfm/ui/AdwComboRow';
import DialogFields from '@/components/dialogs/DialogFields';
import FormDialog from '@/components/dialogs/FormDialog';

export type LoginChoice = 'allowed' | 'forbidden' | 'mixed';

const OPTIONS = [
    {id: 'allowed', label: 'Allowed'},
    {id: 'forbidden', label: 'Forbidden'},
];

/** LoginModal.vue. `mixed` is the state of a selection whose users disagree: pick one to continue. */
export default function LoginModal({
    choice,
    ownUserSelected,
    saving,
    error,
    onChange,
    onSubmit,
    onCancel,
}: {
    choice: LoginChoice;
    ownUserSelected: boolean;
    saving: boolean;
    error: string;
    onChange: (choice: LoginChoice) => void;
    onSubmit: () => void;
    onCancel: () => void;
}) {
    return (
        <FormDialog
            heading='Login'
            body={ownUserSelected ? 'Your own login status will remain unchanged.' : undefined}
            confirmLabel='Save'
            canSave={choice !== 'mixed'}
            saving={saving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <DialogFields onSubmit={onSubmit}>
                <AdwComboRow
                    title='Login'
                    testID='Login'
                    options={choice === 'mixed' ? [{id: 'mixed', label: 'Mixed'}, ...OPTIONS] : OPTIONS}
                    selectedId={choice}
                    onSelect={(id) => onChange(id as LoginChoice)}
                />
            </DialogFields>
        </FormDialog>
    );
}
