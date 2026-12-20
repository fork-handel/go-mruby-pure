import EditPasswordModal from '@/extensions/user-settings/components/EditPasswordModal';
import {changeOwnPassword} from '@/actions/remote/user';
import {useServerUrl} from '@/context/server';
import {showMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

export default function EditPassword() {
    const serverUrl = useServerUrl();
    const close = () => void navigateBack();
    return (
        <EditPasswordModal
            onClose={close}
            onSubmit={async (current: string, next: string) => {
                if (!serverUrl) {
                    throw new Error('No active server connection.');
                }
                const {error} = await changeOwnPassword(serverUrl, current, next);
                if (error) throw error;
                showMessage({title: 'Password changed'});
                close();
            }}
        />
    );
}
