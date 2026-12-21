import FileNameModal from '@/components/logged_in/modals/FileNameModal';
import {usePropsFromParams} from '@/hooks/props_from_params';
import {useSubmit} from '@/hooks/use_submit';
import {navigateBack} from '@/utils/navigation';

export default function SpacesDescription() {
    const {driveId, name, description} = usePropsFromParams<{driveId: string; name: string; description?: string}>();
    const submit = useSubmit();

    return (
        <FileNameModal
            initialName={description ?? ''}
            label='Space subtitle'
            confirmLabel='Save'
            onConfirm={async (value) => {
                await submit(
                    [['space.edit-description', [driveId, {name, description: value}]]],
                    'Failed to change space subtitle',
                    'Space subtitle was changed successfully',
                );
            }}
            onCancel={() => void navigateBack()}
        />
    );
}
