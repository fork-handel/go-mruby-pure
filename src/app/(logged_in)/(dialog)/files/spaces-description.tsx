import FileNameModal from '@/screens/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useNameForm} from '@/hooks/name_form';
import {navigateBack} from '@plaatfm/core/utils/navigation';

export default function SpacesDescription() {
    const {driveId, name, description} = usePropsFromParams<{driveId: string; name: string; description?: string}>();
    const form = useNameForm(description ?? '');

    function submit() {
        void form.request.send(
            [['space.edit-description', [driveId, {name, description: form.name}]]],
            'Space subtitle was changed successfully',
        );
    }

    return (
        <FileNameModal
            heading='Edit space subtitle'
            label='Space subtitle'
            confirmLabel='Save'
            name={form.name}
            canSave
            saving={form.request.saving}
            error={form.request.error}
            onChange={form.setName}
            onSubmit={submit}
            onCancel={() => void navigateBack()}
        />
    );
}
