import CreateUserModal from '@/components/logged_in/admin-settings/users/CreateUserModal';
import {fetchUsers} from '@/commands/remote/user';
import {useServerUrl} from '@/context/server';
import {showErrorMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

export default function CreateUser() {
    const serverUrl = useServerUrl();
    const close = () => void navigateBack();
    return (
        <CreateUserModal
            onClose={close}
            onCreated={() => {
                if (serverUrl) void fetchUsers(serverUrl);
            }}
            onError={(e) => showErrorMessage({title: 'Failed to create user', desc: (e as Error).message})}
        />
    );
}
