import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {updatePermission} from '@/commands/remote/share';
import {useServerUrl} from '@/context/server';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {navigateBack} from '@/utils/navigation';

export default function LinkRename() {
    const {driveId, itemId, permissionId, initialName} = usePropsFromParams<{
        driveId: string;
        itemId?: string;
        permissionId: string;
        initialName?: string;
    }>();
    const serverUrl = useServerUrl();
    const close = () => void navigateBack();

    return (
        <FileNameModal
            initialName={initialName ?? ''}
            label='Link name'
            confirmLabel='Rename'
            onConfirm={async (next) => {
                await updatePermission(serverUrl, driveId, itemId, permissionId, {
                    link: {'@libre.graph.displayName': next},
                });
                close();
            }}
            onCancel={close}
        />
    );
}
