import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {navigateBack} from '@plaatfm/core/utils/navigation';
import {validateSpaceName} from '@/utils/validation/resource';

export default function SpacesRename() {
    const {driveId, name: current} = usePropsFromParams<{driveId: string; name: string}>();
    const form = useNameForm(current, validateSpaceName);

    function submit() {
        if (!form.check()) return;
        void form.request.send([['space.rename', [driveId, {name: form.name}]]], 'Space name was changed successfully');
    }

    return (
        <FileNameModal
            heading='Rename space'
            label='Space name'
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
