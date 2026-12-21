import CreateGroupModal from '@/components/logged_in/admin-settings/groups/CreateGroupModal';
import {fetchGroups} from '@/commands/remote/group';
import {useServerUrl} from '@/context/server';
import {navigateBack} from '@/utils/navigation';

export default function CreateGroup() {
    const serverUrl = useServerUrl();
    const close = () => void navigateBack();
    return (
        <CreateGroupModal
            onClose={close}
            onCreated={() => {
                if (serverUrl) void fetchGroups(serverUrl);
            }}
        />
    );
}
