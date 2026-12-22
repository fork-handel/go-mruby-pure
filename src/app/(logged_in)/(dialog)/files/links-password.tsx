import {useEffect} from 'react';
import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {setLinkPassword} from '@plaatfm/core/commands/remote/share';
import {useServerUrl} from '@plaatfm/core/context/server';
import {useNameForm} from '@/hooks/name_form';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {settleDialogRoute} from '@plaatfm/core/utils/dialogs_store';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateRequired} from '@/utils/validation/resource';

export default function LinkPassword() {
    const {driveId, itemId, permissionId, hasPassword, dialogRequestId} = usePropsFromParams<{
        driveId: string;
        itemId?: string;
        permissionId: string;
        hasPassword?: boolean;
        dialogRequestId?: number;
    }>();
    const serverUrl = useServerUrl();
    const form = useNameForm('', (value) => validateRequired(value, 'The password'));

    useEffect(() => () => settleDialogRoute(dialogRequestId, null), [dialogRequestId]);

    async function submit() {
        if (!form.check()) return;
        form.request.start();
        const res = await setLinkPassword(serverUrl, driveId, itemId, permissionId, form.name);
        if ('error' in res && res.error) return form.request.fail(res.error);
        settleDialogRoute(dialogRequestId, 'ok');
        form.request.complete();
    }

    return (
        <FileNameModal
            secure
            heading='Link password'
            label={hasPassword ? 'Edit password' : 'Set password'}
            confirmLabel='Save'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={() => void submit()}
            onCancel={() => {
                settleDialogRoute(dialogRequestId, null);
                void navigateBack();
            }}
        />
    );
}
