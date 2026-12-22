import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {updatePermission} from '@plaatfm/core/commands/remote/share';
import {useServerUrl} from '@plaatfm/core/context/server';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateRequired} from '@/utils/validation/resource';

export default function LinkRename() {
    const {driveId, itemId, permissionId, initialName} = usePropsFromParams<{
        driveId: string;
        itemId?: string;
        permissionId: string;
        initialName?: string;
    }>();
    const serverUrl = useServerUrl();
    const form = useNameForm(initialName ?? '', (name) => validateRequired(name, 'The link name'));

    async function submit() {
        if (!form.check()) return;
        form.request.start();
        const result = await updatePermission(serverUrl, driveId, itemId, permissionId, {
            link: {'@libre.graph.displayName': form.name},
        });
        if (result && 'error' in result && result.error) return form.request.fail(result.error);
        form.request.complete();
    }

    return (
        <FileNameModal
            heading='Rename link'
            label='Link name'
            confirmLabel='Rename'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={() => void submit()}
            onCancel={() => void navigateBack()}
        />
    );
}
