import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

export default function VaultUnlock() {
    const {root} = usePropsFromParams<{root: string}>();
    const submit = useSubmit();

    return (
        <FileNameModal
            initialName=''
            label='Vault passphrase'
            confirmLabel='Unlock'
            validate={(value) => (value ? undefined : 'The passphrase cannot be empty')}
            onConfirm={async (passphrase) => {
                await submit([['vault.unlock', [root, passphrase]]], 'Failed to unlock the vault');
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
