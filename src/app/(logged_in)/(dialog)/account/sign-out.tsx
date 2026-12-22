import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import {logout} from '@plaatfm/core/commands/remote/session';
import {useServerUrl} from '@plaatfm/core/context/server';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function SignOut() {
    const serverUrl = useServerUrl();
    return (
        <ConfirmDialog
            heading='Log out?'
            body='Are you sure you want to log out?'
            confirmLabel='Log Out'
            destructive
            onSubmit={() => {
                if (serverUrl) void logout(serverUrl, undefined);
                void navigateBack();
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
