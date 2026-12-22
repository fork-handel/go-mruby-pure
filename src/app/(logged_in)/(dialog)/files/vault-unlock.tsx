import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateRequired} from '@/utils/validation/resource';

export default function VaultUnlock() {
    const {root} = usePropsFromParams<{root: string}>();
    const form = useNameForm('', (value) => validateRequired(value, 'The passphrase'));

    function submit() {
        if (!form.check()) return;
        void form.request.send([['vault.unlock', [root, form.name]]]);
    }

    return (
        <FileNameModal
            secure
            heading='Unlock vault'
            label='Passphrase'
            confirmLabel='Unlock'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={submit}
            onCancel={() => void navigateBack()}
        />
    );
}
