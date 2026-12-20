import CreateGroupModal from '@/extensions/admin-settings/components/groups/CreateGroupModal';
import {fetchGroups} from '@/actions/remote/group';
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
