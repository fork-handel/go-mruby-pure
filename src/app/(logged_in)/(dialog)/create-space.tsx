import CreateSpaceModal from '@/components/logged_in/files/modals/CreateSpaceModal';
import {createDrive as createDriveAction} from '@/commands/remote/drive';
import {errorMessage} from '@/api/error';
import {useServerUrl} from '@/context/server';
import {showErrorMessage, showMessage} from '@/store/messages_store';
import {navigateBack} from '@/utils/navigation';

export default function CreateSpace() {
    const serverUrl = useServerUrl();
    const close = () => void navigateBack();
    return (
        <CreateSpaceModal
            onCancel={close}
            onConfirm={async (name: string) => {
                try {
                    // The remote action writes the created drive to
                    // the database itself; a refetch would find it too,
                    // but only after a second round-trip.
                    const {error} = await createDriveAction(serverUrl, {name});
                    if (error) throw error;
                    showMessage({title: 'Space was created successfully'});
                } catch (e) {
                    showErrorMessage({title: 'Failed to create space', desc: errorMessage(e)});
                } finally {
                    close();
                }
            }}
        />
    );
}
