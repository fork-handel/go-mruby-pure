import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {joinPath, parentPath} from '@plaatfm/core/utils/path';
import {validateResourceName} from '@/utils/validation/resource';

export default function Rename() {
    const {driveId, path, name: current} = usePropsFromParams<{driveId: string; path: string; name: string}>();
    const form = useNameForm(current, (name) => validateResourceName(name, []));

    function submit() {
        const next = form.name;
        if (next === current) return void navigateBack();
        if (!form.check()) return;
        void form.request.send([['file.rename', [driveId, path, joinPath(parentPath(path), next)]]]);
    }

    return (
        <FileNameModal
            heading='Rename'
            label='Name'
            confirmLabel='Rename'
            name={form.name}
            fieldError={form.fieldError}
            canSave={form.canSave}
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={submit}
            onCancel={() => void navigateBack()}
        />
    );
}
