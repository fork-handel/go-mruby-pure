import {useEffect, useState} from 'react';
import SetLinkPasswordModal from '@/components/logged_in/files/modals/SetLinkPasswordModal';
import {setLinkPassword} from '@/commands/remote/share';
import {useServerUrl} from '@/context/server';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@/store/dialogs_store';
import {navigateBack} from '@/utils/navigation';

export default function LinkPassword() {
    const {driveId, itemId, permissionId, hasPassword, dialogRequestId} = usePropsFromParams<{
        driveId: string;
        itemId?: string;
        permissionId: string;
        hasPassword?: boolean;
        dialogRequestId?: number;
    }>();
    const serverUrl = useServerUrl();
    const [errorMessage, setErrorMessage] = useState<string>();

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    const close = () => {
        settleDialogRoute(dialogRequestId, null);
        void navigateBack();
    };

    return (
        <SetLinkPasswordModal
            hasPassword={!!hasPassword}
            errorMessage={errorMessage}
            onConfirm={async (password) => {
                try {
                    const res = await setLinkPassword(serverUrl, driveId, itemId, permissionId, password);
                    if ('error' in res && res.error) throw res.error;
                    settleDialogRoute(dialogRequestId, 'ok');
                    void navigateBack();
                } catch (e) {
                    setErrorMessage(e instanceof Error ? e.message : 'Failed to set password');
                }
            }}
            onCancel={close}
        />
    );
}
